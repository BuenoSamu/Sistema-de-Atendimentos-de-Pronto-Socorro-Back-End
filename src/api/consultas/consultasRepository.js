import { STATUS_ATIVOS } from "../../config/dominio.js";
import { HttpError } from "../../utils/HttpError.js";
import { pool } from "../../config/db.js";

export async function listar() {
  const [consultas] = await pool.query(
    "SELECT * FROM consultas ORDER BY id_consulta ASC"
  );
  return consultas;
}

export async function buscarPorId(idConsulta) {
  const [consultas] = await pool.query(
    "SELECT * FROM consultas WHERE id_consulta = ?",
    [idConsulta]
  );
  return consultas[0] || null;
}

export async function criar(idAtendimento, observacoes, medicamentos) {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [atendimentos] = await conexao.query(
      "SELECT status FROM atendimentos WHERE id_atendimento = ? FOR UPDATE", [idAtendimento]
    );
    if (!atendimentos.length) throw new HttpError(404, "Atendimento não encontrado.");
    if (!STATUS_ATIVOS.includes(atendimentos[0].status)) {
      throw new HttpError(409, "O atendimento já está encerrado.");
    }
    const [triagens] = await conexao.query(
      "SELECT id_triagem FROM triagens WHERE id_atendimento = ?", [idAtendimento]
    );
    if (!triagens.length) throw new HttpError(409, "Registre a triagem antes da consulta.");
    const [registrosExistentes] = await conexao.query(
      "SELECT id_consulta FROM consultas WHERE id_atendimento = ?", [idAtendimento]
    );
    if (registrosExistentes.length) {
      throw new HttpError(409, "Este atendimento já possui uma consulta cadastrada.");
    }

    const [resultado] = await conexao.query(
      "INSERT INTO consultas (id_atendimento, observacoes, medicamentos) VALUES (?, ?, ?)",
      [idAtendimento, observacoes, medicamentos]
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

export async function atualizar(idConsulta, dados) {
  const campos = ["observacoes", "medicamentos"].filter(campo => dados[campo] !== undefined);
  if (campos.length === 0) return 0;

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [consultas] = await conexao.query(
      "SELECT id_atendimento FROM consultas WHERE id_consulta = ?", [idConsulta]
    );
    if (!consultas.length) throw new HttpError(404, "Consulta não encontrada.");

    const [atendimentos] = await conexao.query(
      "SELECT status FROM atendimentos WHERE id_atendimento = ? FOR UPDATE",
      [consultas[0].id_atendimento]
    );
    if (!STATUS_ATIVOS.includes(atendimentos[0]?.status)) {
      throw new HttpError(409, "O atendimento já está encerrado.");
    }

    const atribuicoes = campos.map(campo => campo + " = ?").join(", ");
    const valores = campos.map(campo => dados[campo]);
    const [resultado] = await conexao.query(
      `UPDATE consultas SET ${atribuicoes} WHERE id_consulta = ?`,
      [...valores, idConsulta]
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
