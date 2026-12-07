#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <SPI.h>
#include <MFRC522.h>

// Configure os mesmos dados de broker e chave usados no backend.
const char* WIFI_SSID = "NOME_DA_REDE";
const char* WIFI_SENHA = "SENHA_DA_REDE";
const char* MQTT_BROKER = "192.168.1.10"; // IP/host do broker alcançável pelo backend e ESP32
const uint16_t MQTT_PORTA = 1883;
const char* MQTT_USUARIO = ""; // deixe vazio se o broker não exigir usuário
const char* MQTT_SENHA = "";
const char* TOTEM_ID = "UUID_DO_TOTEM_CADASTRADO_NO_BANCO";
const char* TOTEM_API_KEY = "CHAVE_PRIVADA_DO_TOTEM";
const char* PREFIXO_TOPICO = "refe/totens";

// Pinagem do leitor conforme os arquivos de referência em iot/.
constexpr uint8_t PINO_SDA_RFID = 5;
constexpr uint8_t PINO_RST_RFID = 22;

// Motor de passo que libera o cartão (driver tipo A4988/DRV8825/TMC).
// Ajuste os pinos e o número de passos conforme o motor e o driver instalados.
constexpr uint8_t PINO_STEP_MOTOR = 14;   // pulso de passo (STEP)
constexpr uint8_t PINO_DIR_MOTOR = 27;    // sentido de rotação (DIR)
constexpr int16_t PINO_ENABLE_MOTOR = 26; // habilitação (ENABLE); usar -1 se não houver
constexpr uint16_t PASSOS_POR_REVOLUCAO = 200; // ex.: 200 para motor 1.8° com driver em passo cheio
constexpr uint32_t INTERVALO_STEP_US = 1000;   // tempo de cada nível do pulso
constexpr uint8_t DIRECAO_LIBERACAO = HIGH;    // sentido que abre a comporta do cartão

WiFiClient clienteWifi;
PubSubClient mqtt(clienteWifi);
MFRC522 leitor(PINO_SDA_RFID, PINO_RST_RFID);
String topicoEventos;
String topicoComandos;
String topicoRespostas;
String clientId;
String ultimoUidPublicado;
unsigned long ultimaLeituraMs = 0;
unsigned long ultimaTentativaMqttMs = 0;

// Envia um evento RFID ao backend com a chave que identifica o equipamento.
void publicarUidRfid(const String& uid) {
  StaticJsonDocument<256> evento;
  evento["tipo"] = "RFID_SCAN";
  evento["uidRfid"] = uid;
  evento["apiKey"] = TOTEM_API_KEY;

  char payload[256];
  const size_t tamanho = serializeJson(evento, payload, sizeof(payload));
  if (tamanho == 0 || !mqtt.publish(topicoEventos.c_str(), payload, 1, false)) {
    Serial.println("Falha ao publicar a leitura RFID.");
    return;
  }
  Serial.println("UID enviado ao backend: " + uid);
}

// Converte o UID do RC522 para o mesmo formato hexadecimal usado no banco.
String uidParaTexto(byte* bytes, byte tamanho) {
  String uid;
  for (byte i = 0; i < tamanho; i++) {
    if (bytes[i] < 0x10) uid += '0';
    uid += String(bytes[i], HEX);
    if (i < tamanho - 1) uid += ':';
  }
  uid.toUpperCase();
  return uid;
}

// Executa meia rotação no motor de passo para liberar o cartão na comporta.
// Chamada quando o backend confirma a senha e envia o comando LIBERAR_TAG.
void liberarComMotorDePasso() {
  Serial.println("Acionando motor de passo: meia rotação para liberar o cartão.");

  if (PINO_ENABLE_MOTOR >= 0) digitalWrite(PINO_ENABLE_MOTOR, LOW); // ENABLE ativo em nível baixo
  digitalWrite(PINO_DIR_MOTOR, DIRECAO_LIBERACAO);
  delay(5);

  const uint16_t passos = PASSOS_POR_REVOLUCAO / 2;
  for (uint16_t i = 0; i < passos; i++) {
    digitalWrite(PINO_STEP_MOTOR, HIGH);
    delayMicroseconds(INTERVALO_STEP_US);
    digitalWrite(PINO_STEP_MOTOR, LOW);
    delayMicroseconds(INTERVALO_STEP_US);
  }

  delay(300); // pausa para o cartão terminar de sair da comporta
  if (PINO_ENABLE_MOTOR >= 0) digitalWrite(PINO_ENABLE_MOTOR, HIGH); // desabilita o driver
  Serial.println("Meia rotação concluída. Aguarde a retirada do cartão.");
}

// Trata comandos de liberação e mostra os resultados das consultas RFID.
void aoReceberMqtt(char* topico, byte* payload, unsigned int tamanho) {
  if (String(topico) == topicoRespostas) {
    Serial.println("Resposta do backend:");
    Serial.write(payload, tamanho);
    Serial.println();
    return;
  }

  StaticJsonDocument<512> mensagem;
  const DeserializationError erro = deserializeJson(mensagem, payload, tamanho);
  if (erro) {
    Serial.println("Comando MQTT inválido.");
    return;
  }

  if (String(topico) == topicoComandos && String(mensagem["acao"] | "") == "LIBERAR_TAG") {
    liberarComMotorDePasso();
  }
}
// Mantém o Wi-Fi conectado antes de iniciar o tráfego MQTT.
void conectarWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.printf("Conectando ao Wi-Fi %s", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_SENHA);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print('.');
  }
  Serial.printf("\nWi-Fi conectado. IP: %s\n", WiFi.localIP().toString().c_str());
}

// Conecta ao broker e assina os comandos e respostas endereçados a este totem.
void conectarMqtt() {
  if (mqtt.connected() || WiFi.status() != WL_CONNECTED) return;
  if (millis() - ultimaTentativaMqttMs < 5000) return;
  ultimaTentativaMqttMs = millis();

  const String sufixoClientId = String((uint32_t)ESP.getEfuseMac(), HEX);
  clientId = "refe-" + sufixoClientId;
  Serial.printf("Conectando ao broker MQTT %s:%u...\n", MQTT_BROKER, MQTT_PORTA);

  bool conectado;
  if (strlen(MQTT_USUARIO) > 0) {
    conectado = mqtt.connect(clientId.c_str(), MQTT_USUARIO, MQTT_SENHA);
  } else {
    conectado = mqtt.connect(clientId.c_str());
  }

  if (!conectado) {
    Serial.printf("Falha MQTT, código %d. Nova tentativa em 5 s.\n", mqtt.state());
    return;
  }

  mqtt.subscribe(topicoComandos.c_str(), 1);
  mqtt.subscribe(topicoRespostas.c_str(), 1);
  Serial.println("MQTT conectado e inscrito nos tópicos do totem.");
}

// Inicializa RFID, Wi-Fi e tópicos exclusivos do totem cadastrado.
void setup() {
  Serial.begin(115200);
  pinMode(PINO_STEP_MOTOR, OUTPUT);
  pinMode(PINO_DIR_MOTOR, OUTPUT);
  digitalWrite(PINO_STEP_MOTOR, LOW);
  digitalWrite(PINO_DIR_MOTOR, LOW);
  if (PINO_ENABLE_MOTOR >= 0) {
    pinMode(PINO_ENABLE_MOTOR, OUTPUT);
    digitalWrite(PINO_ENABLE_MOTOR, HIGH); // driver desligado até a liberação
  }

  SPI.begin(18, 19, 23, PINO_SDA_RFID);
  leitor.PCD_Init();

  topicoEventos = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/eventos";
  topicoComandos = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/comandos";
  topicoRespostas = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/respostas";

  mqtt.setServer(MQTT_BROKER, MQTT_PORTA);
  mqtt.setCallback(aoReceberMqtt);
  mqtt.setBufferSize(4096);
  conectarWifi();
  conectarMqtt();
  Serial.println("Totem pronto. Aproxime a carteirinha ou a tag RFID.");
}

// Mantém MQTT ativo e envia cada leitura RFID uma vez ao backend.
void loop() {
  if (WiFi.status() != WL_CONNECTED) conectarWifi();
  conectarMqtt();
  mqtt.loop();

  if (!leitor.PICC_IsNewCardPresent() || !leitor.PICC_ReadCardSerial()) return;

  const String uid = uidParaTexto(leitor.uid.uidByte, leitor.uid.size);
  const unsigned long agora = millis();
  if (uid != ultimoUidPublicado || agora - ultimaLeituraMs > 2000) {
    publicarUidRfid(uid);
    ultimoUidPublicado = uid;
    ultimaLeituraMs = agora;
  }

  leitor.PICC_HaltA();
  leitor.PCD_StopCrypto1();
}
