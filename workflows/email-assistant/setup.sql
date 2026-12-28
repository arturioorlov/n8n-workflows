CREATE EXTENSION IF NOT EXISTS vector;
CREATE SCHEMA IF NOT EXISTS mail_assistant;
CREATE TABLE IF NOT EXISTS mail_assistant.answers (
  reference text PRIMARY KEY,
  answer text NOT NULL,
  model text NOT NULL,
  embedding vector(1536) NOT NULL
);
CREATE OR REPLACE FUNCTION mail_assistant.refresh_answers(m text, items jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE n integer;
BEGIN
  IF coalesce(jsonb_array_length(items),0)=0 THEN
    RAISE EXCEPTION 'Refusing an empty knowledge refresh';
  END IF;
  LOCK TABLE mail_assistant.answers IN SHARE ROW EXCLUSIVE MODE;
  DELETE FROM mail_assistant.answers;
  INSERT INTO mail_assistant.answers(reference,answer,model,embedding)
  SELECT a.reference,a.answer,m,a.embedding::vector
  FROM jsonb_to_recordset(items) AS a(reference text,answer text,embedding text);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
