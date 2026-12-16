
CREATE OR REPLACE FUNCTION public.salvar_avaliacao_online(
    p_id uuid,
    p_turma_id uuid,
    p_nome text,
    p_disciplina text,
    p_data date,
    p_quantidade integer,
    p_alternativas integer,
    p_valor numeric,
    p_questoes jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_professor uuid := auth.uid();
    v_id uuid;
BEGIN

    IF v_professor IS NULL THEN
        RAISE EXCEPTION 'Professor não autenticado';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.turmas
        WHERE id = p_turma_id
        AND professor_id = v_professor
    ) THEN
        RAISE EXCEPTION 'Turma inválida';
    END IF;

    IF p_quantidade IS NULL
        OR p_quantidade NOT BETWEEN 1 AND 90
        OR p_alternativas IS NULL
        OR p_alternativas NOT BETWEEN 3 AND 5
        OR p_valor IS NULL
        OR p_valor <= 0
        OR p_data IS NULL
        OR coalesce(trim(p_nome), '') = ''
        OR coalesce(trim(p_disciplina), '') = ''
    THEN
        RAISE EXCEPTION 'Dados da avaliação inválidos';
    END IF;

    IF p_questoes IS NULL
        OR jsonb_typeof(p_questoes) <> 'array'
    THEN
        RAISE EXCEPTION 'Gabarito inválido';
    END IF;

    IF jsonb_array_length(p_questoes) <> p_quantidade THEN
        RAISE EXCEPTION 'Gabarito incompleto';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_to_recordset(p_questoes)
        AS q(numero integer, resposta text, conteudo text)
        WHERE q.numero IS NULL
        OR q.numero NOT BETWEEN 1 AND p_quantidade
        OR q.resposta IS NULL
        OR length(q.resposta) <> 1
        OR strpos(
            left('ABCDE', p_alternativas),
            q.resposta
        ) = 0
    ) THEN
        RAISE EXCEPTION 'Questão inválida';
    END IF;

    IF (
        SELECT count(DISTINCT q.numero)
        FROM jsonb_to_recordset(p_questoes)
        AS q(numero integer)
    ) <> p_quantidade THEN
        RAISE EXCEPTION 'Numeração inválida';
    END IF;

    IF p_id IS NULL THEN

        INSERT INTO public.avaliacoes (
            professor_id, turma_id, nome,
            disciplina, data, quantidade,
            alternativas, valor
        )
        VALUES (
            v_professor, p_turma_id, trim(p_nome),
            trim(p_disciplina), p_data, p_quantidade,
            p_alternativas, p_valor
        )
        RETURNING id INTO v_id;

    ELSE

        PERFORM id FROM public.avaliacoes
        WHERE id = p_id
        AND professor_id = v_professor
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Avaliação não encontrada';
        END IF;

        IF EXISTS (
            SELECT 1 FROM public.resultados
            WHERE avaliacao_id = p_id
        ) THEN
            RAISE EXCEPTION
                'Avaliação possui resultados e não pode ser alterada';
        END IF;

        UPDATE public.avaliacoes
        SET turma_id = p_turma_id,
            nome = trim(p_nome),
            disciplina = trim(p_disciplina),
            data = p_data,
            quantidade = p_quantidade,
            alternativas = p_alternativas,
            valor = p_valor
        WHERE id = p_id
        AND professor_id = v_professor
        RETURNING id INTO v_id;

        DELETE FROM public.gabaritos
        WHERE avaliacao_id = v_id
        AND professor_id = v_professor;

    END IF;

    INSERT INTO public.gabaritos (
        professor_id,
        avaliacao_id,
        numero,
        resposta,
        conteudo
    )
    SELECT
        v_professor,
        v_id,
        q.numero,
        q.resposta,
        coalesce(q.conteudo, '')
    FROM jsonb_to_recordset(p_questoes)
    AS q(
        numero integer,
        resposta text,
        conteudo text
    );

    RETURN v_id;

END;
$$;

REVOKE ALL ON FUNCTION public.salvar_avaliacao_online(
    uuid, uuid, text, text, date,
    integer, integer, numeric, jsonb
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.salvar_avaliacao_online(
    uuid, uuid, text, text, date,
    integer, integer, numeric, jsonb
) TO authenticated;
