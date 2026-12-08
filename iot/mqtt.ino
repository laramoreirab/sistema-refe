#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <SPI.h>
#include <MFRC522.h>

// Wi-Fi
const char* WIFI_SSID = "NOME_DA_REDE";
const char* WIFI_SENHA = "SENHA_DA_REDE";

// EMQX Cloud (use o host do seu cluster e porta TLS 8883)
const char* MQTT_BROKER = "a15e22d8.aka.us-east-1.emqxsl.com";
const uint16_t MQTT_PORTA = 8883;
const char* MQTT_USUARIO = "totem_esp32";
const char* MQTT_SENHA = "sistemarefe2026";

// Identificação do totem e tópicos
const char* TOTEM_ID = "00000000-0000-4000-8000-000000000001";
const char* TOTEM_API_KEY = "chave-teste-totem-01";
const char* PREFIXO_TOPICO = "refe/totens";

// Pinagem do leitor RFID.
constexpr uint8_t PINO_SDA_RFID = 5;
constexpr uint8_t PINO_RST_RFID = 22;

// Pinos de saída (OUTPUT) no ESP32 para IN1, IN2, IN3 e IN4.
constexpr uint8_t PINOS_BOBINA[4] = {32, 33, 26, 27};

// Sequência de 4 passos (full-step) validada no teste do motor.
constexpr uint8_t SEQUENCIA_PASSOS[4][4] = {
  {1, 0, 0, 0},
  {0, 1, 0, 0},
  {0, 0, 1, 0},
  {0, 0, 0, 1}
};

// 512 ciclos de 4 passos = 2048 passos (~1 volta completa no eixo de saída).
constexpr uint16_t CICLOS_POR_REVOLUCAO = 512;
constexpr uint32_t INTERVALO_PASSO_MS = 5;
constexpr bool SENTIDO_HORARIO = true; // false para inverter o sentido da rotação

WiFiClientSecure clienteWifiSecure;
PubSubClient mqtt(clienteWifiSecure);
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

// Aplica uma fase da sequência de 4 passos nas bobinas do motor.
void darPasso(uint8_t passo) {
  for (uint8_t i = 0; i < 4; i++) {
    digitalWrite(PINOS_BOBINA[i], SEQUENCIA_PASSOS[passo][i]);
  }
}

// Desenergiza todas as bobinas após a movimentação.
void desligarBobinas() {
  for (uint8_t i = 0; i < 4; i++) {
    digitalWrite(PINOS_BOBINA[i], LOW);
  }
}

// Executa exatamente uma rotação inteira ao receber o comando LIBERAR_TAG.
void liberarComMotorDePasso() {
  Serial.println("Acionando motor de passo: 1 rotação completa.");

  for (uint16_t ciclo = 0; ciclo < CICLOS_POR_REVOLUCAO; ciclo++) {
    if (SENTIDO_HORARIO) {
      for (int8_t passo = 0; passo < 4; passo++) {
        darPasso(passo);
        delay(INTERVALO_PASSO_MS);
      }
    } else {
      for (int8_t passo = 3; passo >= 0; passo--) {
        darPasso(passo);
        delay(INTERVALO_PASSO_MS);
      }
    }
  }

  desligarBobinas();
  Serial.println("Rotação completa concluída.");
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

// Conecta ao broker EMQX Cloud e assina os comandos e respostas do totem.
void conectarMqtt() {
  if (mqtt.connected() || WiFi.status() != WL_CONNECTED) return;
  if (millis() - ultimaTentativaMqttMs < 5000) return;
  ultimaTentativaMqttMs = millis();

  const String sufixoClientId = String((uint32_t)ESP.getEfuseMac(), HEX);
  clientId = "refe-" + sufixoClientId;
  Serial.printf("Conectando ao EMQX Cloud %s:%u...\n", MQTT_BROKER, MQTT_PORTA);

  bool conectado;
  if (strlen(MQTT_USUARIO) > 0) {
    conectado = mqtt.connect(clientId.c_str(), MQTT_USUARIO, MQTT_SENHA);
  } else {
    conectado = mqtt.connect(clientId.c_str());
  }

  if (!conectado) {
    Serial.printf("Falha MQTT, código %d (TLS estado %d). Nova tentativa em 5 s.\n",
                  mqtt.state(), clienteWifiSecure.lastError(nullptr, 0));
    return;
  }

  mqtt.subscribe(topicoComandos.c_str(), 1);
  mqtt.subscribe(topicoRespostas.c_str(), 1);
  Serial.println("MQTT conectado e inscrito nos tópicos do totem.");
}

// Inicializa RFID, pinos do motor, TLS/Wi-Fi e tópicos exclusivos do totem.
void setup() {
  Serial.begin(115200);

  for (uint8_t i = 0; i < 4; i++) {
    pinMode(PINOS_BOBINA[i], OUTPUT);
    digitalWrite(PINOS_BOBINA[i], LOW);
  }

  SPI.begin(18, 19, 23, PINO_SDA_RFID);
  leitor.PCD_Init();

  topicoEventos = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/eventos";
  topicoComandos = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/comandos";
  topicoRespostas = String(PREFIXO_TOPICO) + "/" + TOTEM_ID + "/respostas";

  // Para desenvolvimento/protótipo com EMQX Cloud; em produção final, prefira setCACert().
  clienteWifiSecure.setInsecure();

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