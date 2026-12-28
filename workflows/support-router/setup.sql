CREATE SCHEMA IF NOT EXISTS task_router;
CREATE TABLE IF NOT EXISTS task_router.operators (
  owner text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS task_router.tasks (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner text NOT NULL REFERENCES task_router.operators,
  queue text NOT NULL CHECK (queue IN ('copy','image','edit','video','research')),
  category text NOT NULL CHECK (category IN ('billing','technical','general')),
  brief text NOT NULL CHECK (length(brief) BETWEEN 1 AND 1800),
  photo text,
  context text,
  revision integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','closed')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS task_router.events (
  owner text NOT NULL REFERENCES task_router.operators,
  message bigint NOT NULL,
  bot_message bigint,
  kind text NOT NULL,
  content text NOT NULL,
  photo text,
  task integer REFERENCES task_router.tasks(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner,message),
  UNIQUE(owner,bot_message)
);
CREATE INDEX IF NOT EXISTS owner_tasks ON task_router.tasks(owner,updated_at DESC);

CREATE OR REPLACE FUNCTION task_router.receive(e jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
  actor text := e->>'owner';
  mid bigint := (e->>'message')::bigint;
  rid bigint := (e->>'reply')::bigint;
  active boolean;
  related jsonb;
  history jsonb;
  available jsonb;
BEGIN
  INSERT INTO task_router.operators(owner) VALUES(actor) ON CONFLICT DO NOTHING;
  SELECT enabled INTO active FROM task_router.operators WHERE owner=actor FOR UPDATE;
  INSERT INTO task_router.events(owner,message,kind,content,photo)
  VALUES(actor,mid,e->>'kind',CASE WHEN active THEN e->>'text' ELSE '' END,
         CASE WHEN active THEN e->>'photo' END)
  ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN jsonb_build_object('duplicate',true); END IF;
  IF (e->>'kind') IN ('start','stop') THEN
    active := e->>'kind'='start';
    UPDATE task_router.operators SET enabled=active WHERE owner=actor;
  END IF;

  SELECT jsonb_build_object('text',content,'kind',kind,'task',task,'photo',photo)
    INTO related FROM task_router.events
    WHERE owner=actor AND (message=rid OR bot_message=rid) AND message<mid LIMIT 1;
  SELECT coalesce(jsonb_agg(r ORDER BY r.message),'[]'::jsonb) INTO history FROM (
    SELECT message,kind,left(content,500) AS text,task
    FROM task_router.events
    WHERE owner=actor AND message<mid AND created_at>now()-interval '24 hours'
    ORDER BY message DESC LIMIT 6
  ) r;
  SELECT coalesce(jsonb_agg(t),'[]'::jsonb) INTO available FROM (
    SELECT id,revision,queue,category,brief,photo IS NOT NULL AS "hasPhoto"
    FROM task_router.tasks
    WHERE owner=actor AND status IN ('pending','completed')
    ORDER BY (id=(related->>'task')::integer) DESC,updated_at DESC LIMIT 8
  ) t;
  RETURN jsonb_build_object('current',e,'enabled',active,'reply',related,'recent',history,'tasks',available);
END;
$$;

CREATE OR REPLACE FUNCTION task_router.apply_change(c jsonb, revise boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
  actor text := c->>'owner';
  mid bigint := (c->>'message')::bigint;
  changed task_router.tasks%ROWTYPE;
  active boolean;
BEGIN
  SELECT enabled INTO active FROM task_router.operators WHERE owner=actor FOR UPDATE;
  IF active IS NOT TRUE THEN RETURN NULL; END IF;
  PERFORM 1 FROM task_router.events WHERE owner=actor AND message=mid AND task IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF revise THEN
    UPDATE task_router.tasks SET
      queue=c->>'queue',category=c->>'category',brief=c->>'brief',
      photo=coalesce(c->>'photo',photo),context=coalesce(c->>'context',context),
      revision=revision+1,status='pending',updated_at=now()
    WHERE owner=actor AND id=(c->>'target')::integer AND revision=(c->>'revision')::integer
      AND status IN ('pending','completed')
    RETURNING * INTO changed;
    IF NOT FOUND THEN RETURN NULL; END IF;
  ELSE
    INSERT INTO task_router.tasks(owner,queue,category,brief,photo,context)
    VALUES(actor,c->>'queue',c->>'category',c->>'brief',c->>'photo',c->>'context')
    RETURNING * INTO changed;
  END IF;
  UPDATE task_router.events SET task=changed.id WHERE owner=actor AND message=mid;
  RETURN to_jsonb(changed)-'owner';
END;
$$;
