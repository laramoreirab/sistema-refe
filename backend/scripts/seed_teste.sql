-- Dados de teste do totem Refê. Pode ser executado várias vezes:
-- apaga somente os registros de teste (IDs fixos abaixo) e recria tudo.
--
--   Estudante : chaveiro 01:53:49:A4 como carteirinha, saldo R$ 21,30
--   Visitante : senha 123456, retira o cartão 3A:E6:7F:05
--   Totem     : id 00000000-0000-4000-8000-000000000001
--               chave "chave-teste-totem-01"

BEGIN;

-- ───────────── limpeza (ordem respeita as chaves estrangeiras) ─────────────
DELETE FROM "emprestimos_tag" WHERE "passeId" = '00000000-0000-4000-8000-000000000041';
DELETE FROM "dispensacoes"    WHERE "passeId" = '00000000-0000-4000-8000-000000000041'
                                 OR "totemId" = '00000000-0000-4000-8000-000000000001';
DELETE FROM "tentativas_senha" WHERE "totemId" = '00000000-0000-4000-8000-000000000001';
DELETE FROM "consultas_carteirinha" WHERE "totemId" = '00000000-0000-4000-8000-000000000001';
DELETE FROM "tags"          WHERE "id" = '00000000-0000-4000-8000-000000000051';
DELETE FROM "passes"        WHERE "id" = '00000000-0000-4000-8000-000000000041';
DELETE FROM "movimentacoes" WHERE "contaId" = '00000000-0000-4000-8000-000000000021';
DELETE FROM "pagamentos"    WHERE "compraId" IN ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000032');
DELETE FROM "compras"       WHERE "id" IN ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000032');
DELETE FROM "produtos"      WHERE "id" = '00000000-0000-4000-8000-000000000061';
DELETE FROM "contas_credito" WHERE "id" = '00000000-0000-4000-8000-000000000021';
DELETE FROM "carteirinhas"  WHERE "id" = '00000000-0000-4000-8000-000000000071';
DELETE FROM "usuarios"      WHERE "id" IN ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012');
DELETE FROM "totens"        WHERE "id" = '00000000-0000-4000-8000-000000000001';

-- ───────────── totem ─────────────
INSERT INTO "totens" ("id","nome","localizacao","status","apiKeyHash","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000001','Totem Teste','Bancada','ATIVO',
        encode(sha256(convert_to('chave-teste-totem-01','UTF8')),'hex'),
        now() AT TIME ZONE 'UTC');

-- ───────────── usuários ─────────────
INSERT INTO "usuarios" ("id","tipo","nome","email","matricula","atualizadoEm") VALUES
 ('00000000-0000-4000-8000-000000000011','ESTUDANTE','Ana Estudante','ana.teste@exemplo.com','TESTE001', now() AT TIME ZONE 'UTC'),
 ('00000000-0000-4000-8000-000000000012','VISITANTE','Bruno Visitante','bruno.teste@exemplo.com',NULL, now() AT TIME ZONE 'UTC');

-- ───────────── estudante: carteirinha + saldo + extrato ─────────────
INSERT INTO "carteirinhas" ("id","usuarioId","uidRfid","status","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000071','00000000-0000-4000-8000-000000000011',
        '01:53:49:A4','ATIVA', now() AT TIME ZONE 'UTC');

INSERT INTO "contas_credito" ("id","usuarioId","saldoCentavos","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011',
        2130, now() AT TIME ZONE 'UTC');

INSERT INTO "compras" ("id","usuarioId","tipo","valorCentavos","status","pagaEm","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000011',
        'RECARGA_CREDITO',2130,'PAGA', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC');

INSERT INTO "pagamentos" ("id","compraId","provedor","idExterno","status","valorCentavos","confirmadoEm","simulado","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000081','00000000-0000-4000-8000-000000000031',
        'SIMULADO','teste-recarga','CONFIRMADO',2130, now() AT TIME ZONE 'UTC', true, now() AT TIME ZONE 'UTC');

INSERT INTO "movimentacoes" ("id","contaId","tipo","valorCentavos","saldoAposCentavos","compraId","descricao")
VALUES ('00000000-0000-4000-8000-000000000091','00000000-0000-4000-8000-000000000021',
        'CREDITO_RECARGA',2130,2130,'00000000-0000-4000-8000-000000000031','Recarga via PIX');

-- ───────────── visitante: produto + compra paga + passe (senha) ─────────────
INSERT INTO "produtos" ("id","nome","valorCentavos","validadePasseMin","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000061','Refeição avulsa (teste)',710,120, now() AT TIME ZONE 'UTC');

INSERT INTO "compras" ("id","usuarioId","tipo","produtoId","valorCentavos","status","pagaEm","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000012',
        'REFEICAO_VISITANTE','00000000-0000-4000-8000-000000000061',710,'PAGA',
        now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC');

INSERT INTO "pagamentos" ("id","compraId","provedor","idExterno","status","valorCentavos","confirmadoEm","simulado","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000082','00000000-0000-4000-8000-000000000032',
        'SIMULADO','teste-visitante','CONFIRMADO',710, now() AT TIME ZONE 'UTC', true, now() AT TIME ZONE 'UTC');

-- Validade de 30 dias só para facilitar os testes.
INSERT INTO "passes" ("id","compraId","usuarioId","senha","status","expiraEm","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000041','00000000-0000-4000-8000-000000000032',
        '00000000-0000-4000-8000-000000000012','123456','ATIVO',
        (now() AT TIME ZONE 'UTC') + interval '30 days', now() AT TIME ZONE 'UTC');

-- ───────────── cartão que o visitante retira (estoque do totem) ─────────────
INSERT INTO "tags" ("id","uidRfid","codigo","formato","status","totemId","posicao","atualizadoEm")
VALUES ('00000000-0000-4000-8000-000000000051','3A:E6:7F:05','CARTAO-01','CARTAO','DISPONIVEL',
        '00000000-0000-4000-8000-000000000001',1, now() AT TIME ZONE 'UTC');

COMMIT;