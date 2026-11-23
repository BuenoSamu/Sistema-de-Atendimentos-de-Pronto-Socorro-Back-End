import { STATUS_ATIVOS } from "../../config/dominio.js";
import { HttpError } from "../../utils/HttpError.js";
import { pool } from "../../config/db.js";

const CAMPOS_PERMITIDOS = [
  "pressao_sistolica",
  "pressao_diastolica",
  "temperatura",
  "batimentos_cardiacos",
  "queixas",
  "classificacao_manchester"
];

export async function listar({ classificacao } = {}) {
  let sql = "SELECT * FROM triagens";
  const valores = [];

  if (classificacao) {
    sql += " WHERE classificacao_manchester = ?";
    valores.push(classificacao);
  }

  sql += " ORDER BY id_triagem ASC";

  const [triagens] = await pool.query(sql, valores);
  return triagens;
}

export async function buscarPorId(idTriagem) {
  const [triagens] = await pool.query(
    "SELECT * FROM triagens WHERE id_triagem = ?",
    [idTriagem]
  );
  return triagens[0] || null;
}

export async function criar(dados) {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [atendimentos] = await conexao.query(
      "SELECT status FROM atendimentos WHERE id_atendimento = ? FOR UPDATE", [dados.id_atendimento]
    );
    if (!atendimentos.length) throw new HttpError(404, "Atendimento não encontrado.");
    if (!STATUS_ATIVOS.includes(atendimentos[0].status)) {
      throw new HttpError(409, "O atendimento já está encerrado.");
    }
    const [registrosExistentes] = await conexao.query(
      "SELECT id_triagem FROM triagens WHERE id_atendimento = ?", [dados.id_atendimento]
    );
    if (registrosExistentes.length) {
      throw new HttpError(409, "Este atendimento já possui uma triagem cadastrada.");
    }

    const [resultado] = await conexao.query(
      `INSERT INTO triagens (
        id_atendimento, pressao_sistolica, pressao_diastolica, temperatura,
        batimentos_cardiacos, queixas, classificacao_manchester
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [dados.id_atendimento, dados.pressao_sistolica, dados.pressao_diastolica,
        dados.temperatura, dados.batimentos_cardiacos, dados.queixas, dados.classificacao_manchester]
    );
    await conexao.query(
      "UPDATE atendimentos SET status = 'CONSULTA_PENDENTE' WHERE id_atendimento = ?", [dados.id_atendimento]
    );
    await conexao.commit();
    return resultado.insertId;
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

export async function atualizar(idTriagem, dados) {
  // Só usa colunas da lista permitida, nunca nomes vindos direto do body no SQL.
  const campos = Object.keys(dados).filter(campo => CAMPOS_PERMITIDOS.includes(campo));
  if (campos.length === 0) return 0;

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [triagens] = await conexao.query(
      "SELECT id_atendimento FROM triagens WHERE id_triagem = ?", [idTriagem]
    );
    if (!triagens.length) throw new HttpError(404, "Triagem não encontrada.");

    const [atendimentos] = await conexao.query(
      "SELECT status FROM atendimentos WHERE id_atendimento = ? FOR UPDATE",
      [triagens[0].id_atendimento]
    );
    if (!STATUS_ATIVOS.includes(atendimentos[0]?.status)) {
      throw new HttpError(409, "O atendimento já está encerrado.");
    }

    const atribuicoes = campos.map(campo => `${campo} = ?`).join(", ");
    const valores = campos.map(campo => dados[campo]);
    const [resultado] = await conexao.query(
      `UPDATE triagens SET ${atribuicoes} WHERE id_triagem = ?`,
      [...valores, idTriagem]
    );
    await conexao.commit();
    return resultado.affectedRows;
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}
