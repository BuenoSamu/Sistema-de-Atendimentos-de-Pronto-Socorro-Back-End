export const STATUS_ATIVOS = Object.freeze(["TRIAGEM_PENDENTE", "CONSULTA_PENDENTE"]);
export const STATUS_ENCERRADOS = Object.freeze(["FINALIZADO", "CANCELADO"]);
export const STATUS_ATENDIMENTO = Object.freeze([...STATUS_ATIVOS, ...STATUS_ENCERRADOS]);

export const CLASSIFICACOES_MANCHESTER = Object.freeze([
  "VERMELHO", "LARANJA", "AMARELO", "VERDE", "AZUL",
]);
