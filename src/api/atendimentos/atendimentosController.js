import { STATUS_ATENDIMENTO, STATUS_ENCERRADOS } from "../../config/dominio.js";
import * as atendimentosRepository from "./atendimentosRepository.js";

export async function listarAtendimentos(req, res, next) {
  try {
    const { status, id_paciente } = req.query;
    const filtros = {};

    if (status) {
      const statusFormatado = status.toUpperCase();

      if (!STATUS_ATENDIMENTO.includes(statusFormatado)) {
        return res.status(400).json({
          mensagem: "Status do atendimento inválido."
        });
      }
      filtros.status = statusFormatado;
    }

    if (id_paciente) {
      const idPaciente = Number(id_paciente);

      if (!Number.isInteger(idPaciente) || idPaciente <= 0) {
        return res.status(400).json({
          mensagem: "ID do paciente inválido."
        });
      }
      filtros.idPaciente = idPaciente;
    }

    const atendimentos = await atendimentosRepository.listar(filtros);
    return res.status(200).json(atendimentos);

  } catch (error) {
    next(error);
  }
}

export async function buscarAtendimentoPorId(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "ID do atendimento inválido."
      });
    }

    const atendimento = await atendimentosRepository.buscarPorId(id);

    if (!atendimento) {
      return res.status(404).json({
        mensagem: "Atendimento não encontrado."
      });
    }

    return res.status(200).json(atendimento);

  } catch (error) {
    next(error);
  }
}

export async function cadastrarAtendimento(req, res, next) {
  try {
    const { id_paciente } = req.body;

    if (!id_paciente) {
      return res.status(400).json({
        mensagem: "O ID do paciente é obrigatório."
      });
    }

    const idPaciente = Number(id_paciente);

    if (!Number.isInteger(idPaciente) || idPaciente <= 0) {
      return res.status(400).json({
        mensagem: "ID do paciente inválido."
      });
    }

    const existe = await atendimentosRepository.pacienteExiste(idPaciente);

    if (!existe) {
      return res.status(404).json({
        mensagem: "Paciente não encontrado."
      });
    }

    const idAtendimento = await atendimentosRepository.criar(idPaciente);

    return res.status(201).json({
      mensagem: "Atendimento criado com sucesso.",
      id_atendimento: idAtendimento
    });

  } catch (error) {
    next(error);
  }
}

export async function atualizarStatusAtendimento(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "ID do atendimento inválido."
      });
    }

    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        mensagem: "O status do atendimento é obrigatório."
      });
    }

    const novoStatus = status.toUpperCase();

    if (!STATUS_ATENDIMENTO.includes(novoStatus)) {
      return res.status(400).json({
        mensagem: "Status do atendimento inválido."
      });
    }

    const atendimento = await atendimentosRepository.buscarPorId(id);

    if (!atendimento) {
      return res.status(404).json({
        mensagem: "Atendimento não encontrado."
      });
    }

    if (atendimento.status === novoStatus) {
      return res.status(200).json({ mensagem: "O atendimento já está com o status informado." });
    }
    if (STATUS_ENCERRADOS.includes(atendimento.status)) {
      return res.status(409).json({ mensagem: "O atendimento já foi encerrado e não pode mudar de status." });
    }
    if (!STATUS_ENCERRADOS.includes(novoStatus)) {
      return res.status(409).json({ mensagem: "O status pendente é atualizado ao registrar a triagem." });
    }

    const linhasAtualizadas = await atendimentosRepository.encerrar(id, novoStatus);

    if (linhasAtualizadas === 0) {
      // Outra requisição pode ter encerrado o atendimento enquanto esta aguardava.
      const atendimentoAtual = await atendimentosRepository.buscarPorId(id);
      if (atendimentoAtual?.status === novoStatus) {
        return res.status(200).json({ mensagem: "O atendimento já está com o status informado." });
      }
      if (STATUS_ENCERRADOS.includes(atendimentoAtual?.status)) {
        return res.status(409).json({ mensagem: "O atendimento já foi encerrado e não pode mudar de status." });
      }
      return res.status(409).json({ mensagem: "Registre a triagem e a consulta antes de finalizar o atendimento." });
    }

    return res.status(200).json({
      mensagem: "Atendimento atualizado com sucesso."
    });

  } catch (error) {
    next(error);
  }
}