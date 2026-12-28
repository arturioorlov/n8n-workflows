CREATE EXTENSION IF NOT EXISTS vector;
CREATE SCHEMA IF NOT EXISTS mail_knowledge;
CREATE TABLE IF NOT EXISTS mail_knowledge.passages (
  message_id text NOT NULL,
  thread_id text NOT NULL,
  subject text NOT NULL,
  embedding_model text NOT NULL,
  part integer NOT NULL CHECK (part > 0),
  passage text NOT NULL,
  embedding vector(1536) NOT NULL,
  indexed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, part)
);
CREATE OR REPLACE FUNCTION mail_knowledge.replace_message(
  msg text, thread_ref text, title text, model text, chunks jsonb
) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE n integer;
BEGIN
  IF coalesce(jsonb_array_length(chunks),0) < 1 THEN
    RAISE EXCEPTION 'Missing chunks';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(msg,0));
  DELETE FROM mail_knowledge.passages WHERE message_id=msg;
  INSERT INTO mail_knowledge.passages(message_id,thread_id,subject,embedding_model,part,passage,embedding)
  SELECT msg,thread_ref,title,model,c.part,c.passage,c.embedding::vector
  FROM jsonb_to_recordset(chunks) AS c(part integer,passage text,embedding text);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
