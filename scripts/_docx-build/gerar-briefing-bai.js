const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
  LevelFormat,
  PageNumber,
  Header,
  Footer,
  convertInchesToTwip,
} = require('docx');

const outPath = path.join(
  __dirname,
  '..',
  '..',
  'docs',
  'Briefing-Reuniao-BAI-KwanzaPay-GPO.docx'
);

const thin = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
const borders = { top: thin, bottom: thin, left: thin, right: thin };

function cell(label, opts = {}) {
  const { bold = false, width = 2340, shading = null } = opts;
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: shading ? { type: ShadingType.CLEAR, fill: shading } : undefined,
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text: label,
            bold,
            size: 20,
            font: 'Calibri',
            color: shading === '101B35' ? 'FFFFFF' : '1E293B',
          }),
        ],
      }),
    ],
  });
}

function p(label, opts = {}) {
  return new Paragraph({
    spacing: { after: 160, line: 276 },
    children: [
      new TextRun({
        text: label,
        font: 'Calibri',
        size: opts.size || 22,
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italics),
        color: opts.color || '1E293B',
      }),
    ],
  });
}

function bullet(label) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text: label, font: 'Calibri', size: 21, color: '1E293B' })],
  });
}

function numbered(label, ref = 'numbers') {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text: label, font: 'Calibri', size: 21, color: '1E293B' })],
  });
}

function h1(label) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 280, after: 160 },
    children: [
      new TextRun({ text: label, font: 'Calibri', bold: true, size: 28, color: '101B35' }),
    ],
  });
}

function h2(label) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [
      new TextRun({ text: label, font: 'Calibri', bold: true, size: 24, color: '1E3A5F' }),
    ],
  });
}

function quote(label) {
  return new Paragraph({
    spacing: { before: 120, after: 160 },
    border: {
      left: { style: BorderStyle.SINGLE, size: 24, color: '2563EB', space: 12 },
    },
    indent: { left: 200 },
    children: [
      new TextRun({
        text: label,
        font: 'Calibri',
        italics: true,
        size: 21,
        color: '334155',
      }),
    ],
  });
}

function level(reference, format, text) {
  return {
    reference,
    levels: [
      {
        level: 0,
        format,
        text,
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 420, hanging: 220 } } },
      },
    ],
  };
}

const doc = new Document({
  numbering: {
    config: [
      level('bullets', LevelFormat.BULLET, '•'),
      level('numbers', LevelFormat.DECIMAL, '%1.'),
      level('ask', LevelFormat.DECIMAL, '%1.'),
      level('pedidos', LevelFormat.DECIMAL, '%1.'),
      level('fluxo', LevelFormat.DECIMAL, '%1.'),
      level('next', LevelFormat.DECIMAL, '%1.'),
    ],
  },
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(0.7),
            bottom: convertInchesToTwip(0.7),
            left: convertInchesToTwip(0.75),
            right: convertInchesToTwip(0.75),
          },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: 'KwanzaPay  ·  Documento para reunião com o Banco BAI',
                  font: 'Calibri',
                  size: 16,
                  color: '64748B',
                }),
              ],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'KwanzaPay — Briefing GPO / Banco BAI  ·  Página ',
                  font: 'Calibri',
                  size: 16,
                  color: '64748B',
                }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: 'Calibri',
                  size: 16,
                  color: '64748B',
                }),
              ],
            }),
          ],
        }),
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: 'KWANZAPAY',
              bold: true,
              font: 'Calibri',
              size: 36,
              color: '101B35',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: 'Briefing para reunião com o Banco BAI',
              bold: true,
              font: 'Calibri',
              size: 28,
              color: '1E3A5F',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: 'Pedido de Gateway de Pagamentos Online (GPO) — Multicaixa Express',
              font: 'Calibri',
              size: 20,
              color: '64748B',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 280 },
          children: [
            new TextRun({
              text: 'Versão para impressão  ·  Destinatário: Gestor de Empresas / Área Digital  ·  2026',
              font: 'Calibri',
              size: 18,
              color: '94A3B8',
            }),
          ],
        }),

        h1('1. Quem somos'),
        p(
          'A KwanzaPay é uma plataforma angolana de pagamentos online (gateway) que permite a empresas e desenvolvedores aceitar pagamentos digitais (Multicaixa Express) nas suas aplicações e sites, com uma API única, checkout hospedado e painel de gestão.'
        ),
        p(
          'Objectivo desta reunião: obter o apoio do BAI como banco de apoio para adesão ao GPO da EMIS e definir o modelo de liquidação para os nossos parceiros comerciais.'
        ),

        h1('2. O que pedimos (frase para a reunião)'),
        quote(
          '“Somos uma plataforma: os nossos clientes cadastram-se connosco, não pedem GPO no banco deles, e querem receber no IBAN deles. Nós pedimos um GPO (API) para a KwanzaPay e precisamos do vosso apoio para onboarding de sub-comerciantes / liquidação para IBAN de terceiros.”'
        ),

        h1('3. Modelo de negócio pretendido (Modelo C)'),
        p(
          'Os parceiros da KwanzaPay não precisam de solicitar GPO no seu banco de origem. Basta cadastrarem-se na plataforma, concluírem KYC e indicarem o IBAN de recebimento. A KwanzaPay gera as credenciais de integração (chaves API, checkout e webhooks). Os pagamentos devem chegar à conta bancária do parceiro.'
        ),

        new Table({
          width: { size: 9360, type: WidthType.DXA },
          columnWidths: [2400, 6960],
          rows: [
            new TableRow({
              children: [
                cell('Quem', { bold: true, width: 2400, shading: '101B35' }),
                cell('Responsabilidade', {
                  bold: true,
                  width: 6960,
                  shading: '101B35',
                }),
              ],
            }),
            new TableRow({
              children: [
                cell('Parceiro (comerciante)', { bold: true, width: 2400 }),
                cell(
                  'Cadastro + KYC + IBAN; integra as chaves KwanzaPay na sua aplicação.',
                  { width: 6960 }
                ),
              ],
            }),
            new TableRow({
              children: [
                cell('KwanzaPay', { bold: true, width: 2400, shading: 'F1F5F9' }),
                cell(
                  'Contrato GPO com BAI/EMIS; gera credenciais; orquestra pagamentos; cobra comissão/assinatura.',
                  { width: 6960, shading: 'F1F5F9' }
                ),
              ],
            }),
            new TableRow({
              children: [
                cell('BAI + EMIS', { bold: true, width: 2400 }),
                cell(
                  'Processam Multicaixa Express no âmbito do GPO acordado com a KwanzaPay.',
                  { width: 6960 }
                ),
              ],
            }),
            new TableRow({
              children: [
                cell('Conta do parceiro', {
                  bold: true,
                  width: 2400,
                  shading: 'F1F5F9',
                }),
                cell(
                  'Destino final do valor (IBAN do parceiro, em qualquer banco).',
                  { width: 6960, shading: 'F1F5F9' }
                ),
              ],
            }),
          ],
        }),

        new Paragraph({ spacing: { after: 160 }, children: [] }),

        h2('Fluxo resumido'),
        numbered(
          'Parceiro cadastra-se na KwanzaPay (NIF, KYC, IBAN) — sem pedir GPO no banco dele.',
          'fluxo'
        ),
        numbered('KwanzaPay aprova e gera chaves API + checkout.', 'fluxo'),
        numbered(
          'Cliente final paga na app/site do parceiro via Multicaixa Express (GPO).',
          'fluxo'
        ),
        numbered('Operação processada sob o acordo KwanzaPay ↔ BAI / EMIS.', 'fluxo'),
        numbered('Valor creditado no IBAN do parceiro (caminho C1 ou C2 abaixo).', 'fluxo'),
        numbered('KwanzaPay retém comissão ou factura assinatura.', 'fluxo'),

        h1('4. Duas formas de liquidação a validar com o BAI'),
        h2('Caminho C1 — Sub-comerciantes / multi-estabelecimento (preferível)'),
        bullet(
          'Vários estabelecimentos/sub-IDs sob o GPO da KwanzaPay, cada um com IBAN do parceiro.'
        ),
        bullet('Liquidação o mais directa possível na conta do parceiro.'),
        bullet('KwanzaPay cobra fee por factura ou split acordado.'),

        h2('Caminho C2 — Conta KwanzaPay + payout'),
        bullet('BAI credita primeiro a conta empresarial da KwanzaPay.'),
        bullet(
          'KwanzaPay transfere (payout) para o IBAN do parceiro (qualquer banco), líquido da comissão.'
        ),
        bullet(
          'Exige enquadramento contratual/compliance claro (custódia/repasse de fundos).'
        ),

        p(
          'Pedido ao BAI: indicar qual caminho é suportado e sob que condições (PST-SP, subadquirente, marketplace, outro).',
          { italics: true, color: '475569' }
        ),

        h1('5. Pedidos concretos nesta reunião'),
        numbered(
          'Adesão ao GPO / Multicaixa Express (API) para a empresa KwanzaPay, com ambiente de testes.',
          'pedidos'
        ),
        numbered(
          'Esclarecimento sobre marketplace / sub-comerciantes (vários IBANs sob o nosso GPO).',
          'pedidos'
        ),
        numbered(
          'Se aplicável: mecanismo de payout para IBAN noutro banco (SPI/transferência), prazos e custos.',
          'pedidos'
        ),
        numbered(
          'Preçário transaccional, prazos de liquidação (D+), chargebacks e KYC mínimo dos parceiros.',
          'pedidos'
        ),
        numbered(
          'Documentação técnica oficial, credenciais de sandbox e contactos de certificação EMIS.',
          'pedidos'
        ),
        numbered(
          'Confirmar diferença face ao BAI PAGA (o alvo é GPO EMIS / Multicaixa Express).',
          'pedidos'
        ),

        h1('6. Checklist de perguntas (para anotar respostas)'),
        numbered('O BAI disponibiliza GPO EMIS (MCX Express) API para a conta KwanzaPay?', 'ask'),
        numbered(
          'Os parceiros podem não pedir GPO no banco deles e mesmo assim receber no IBAN próprio?',
          'ask'
        ),
        numbered(
          'Preferem sub-comerciantes (C1) ou liquidação na nossa conta + payout (C2)?',
          'ask'
        ),
        numbered('Qual o preçário por transacção e o prazo de liquidação (D+)?', 'ask'),
        numbered('Payout para IBAN noutro banco: como, custo e prazo?', 'ask'),
        numbered('KYC mínimo exigido (empresa vs particular/ENI)?', 'ask'),
        numbered('Enquadramento: PST-SP, subadquirente ou outro contrato?', 'ask'),
        numbered('Sandbox + certificação: prazos e contactos?', 'ask'),
        numbered('Como funcionam callbacks/webhooks de confirmação de pagamento?', 'ask'),
        numbered('Há overlap ou alternativa com BAI PAGA?', 'ask'),

        new Paragraph({ spacing: { before: 120 }, children: [] }),
        p('Notas da reunião / respostas do BAI:', { bold: true }),
        p('_________________________________________________________________'),
        p('_________________________________________________________________'),
        p('_________________________________________________________________'),
        p('_________________________________________________________________'),
        p('_________________________________________________________________'),
        p('_________________________________________________________________'),

        h1('7. Pré-requisitos do nosso lado'),
        bullet('Sociedade constituída com NIF válido.'),
        bullet('Conta empresarial activa no BAI.'),
        bullet('Dados dos assinantes da conta actualizados.'),
        bullet('URL da plataforma / checkout (ex.: checkout.kwanzapay.ao).'),
        bullet('Responsáveis comercial e técnico com email e telemóvel.'),
        bullet('Parecer jurídico sobre o modelo agregador (em paralelo).'),

        h1('8. Contactos de referência'),
        bullet('BAI Empresas: 924 100 100'),
        bullet('EMIS (canal): +244 923 168 840 · WhatsApp +244 959 168 840'),
        bullet('KwanzaPay — suporte: appkwanzapay@gmail.com · +244 921 923 232'),

        h1('9. Próximos passos desejados'),
        numbered('Receber formulário de adesão GPO e lista de documentos.', 'next'),
        numbered('Agendar alinhamento técnico (API / sandbox).', 'next'),
        numbered('Confirmar por escrito o caminho C1 ou C2 e o preçário.', 'next'),
        numbered('Assinatura de contrato e início dos testes.', 'next'),

        new Paragraph({ spacing: { before: 360 }, children: [] }),
        p(
          'Documento preparado com base na visão de produto KwanzaPay (Modelo C — plataforma agregadora). Não substitui parecer jurídico nem a documentação oficial do BAI/EMIS.',
          { italics: true, size: 18, color: '64748B' }
        ),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(outPath, buffer);
  console.log('OK:', outPath);
});
