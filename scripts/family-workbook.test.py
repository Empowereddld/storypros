"""Exercise the real migration in a disposable, socket-only PostgreSQL cluster.

Requires PostgreSQL 17 tools and pg_cron on PATH, plus openpyxl. Run as a
non-root user. No existing database, app credentials or real answers are used.
"""

from base64 import b64decode
from io import BytesIO
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

from openpyxl import load_workbook

MIGRATION = Path(__file__).resolve().parents[1] / "drizzle/migrations/0003_storypros_family_workbook.sql"
PARENT = "00000000-0000-4000-8000-000000000002"
READER = "00000000-0000-4000-8000-000000000001"
RECEIPT = "00000000-0000-4000-8000-000000000011"


def test_report(run):
    run(f"""
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz,
      deleted_at timestamptz, banned_until timestamptz, is_anonymous boolean DEFAULT false);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT current_setting('request.jwt.claim.sub', true)::uuid
    $$;
    INSERT INTO auth.users(id,email,email_confirmed_at)
    VALUES ('{PARENT}', 'parent@example.invalid',now()), ('{READER}','hello@empowereddld.com',now());
    """)
    migration = MIGRATION.read_text()
    run(migration)
    parent = f"SET ROLE authenticated; SET request.jwt.claim.sub='{PARENT}';"
    reader = f"SET ROLE authenticated; SET request.jwt.claim.sub='{READER}';"
    run("""
    DO $$ BEGIN
      ASSERT NOT has_schema_privilege('anon','family_reporting','usage');
      ASSERT NOT has_schema_privilege('authenticated','family_reporting','usage');
      ASSERT NOT has_function_privilege('anon','public.storypros_family_workbook(integer)','execute');
      ASSERT NOT has_function_privilege('authenticated','family_reporting.flush()','execute');
      ASSERT (SELECT count(*) FROM cron.job WHERE jobname='storypros-family-workbook'
              AND active AND schedule='*/10 * * * *') = 1;
    END $$;
    """)
    assert run(parent + "SELECT public.storypros_family_workbook(1) IS NULL") == "t"
    submit = f"""SELECT public.submit_storypros_family_answers('{RECEIPT}','CA',
        ARRAY['ADHD','Dyslexia'],ARRAY['Private Facebook group','Other'],'Books & music');"""
    for bad in ("=1+1", "test@example.invalid", "123-456-7890"):
        assert run(parent + submit.replace("Books & music", bad)) == "f"
    assert run(parent + submit) == run(parent + submit) == "t"
    assert run("SELECT count(*) FROM family_reporting.inbox") == "1"
    run("SELECT family_reporting.flush()")
    assert run("SELECT count(*) FROM family_reporting.inbox") == "0"
    assert run(parent + submit) == "t"
    assert run("SELECT count(*) FROM family_reporting.inbox") == "0"
    run(migration)
    assert run(parent + """SELECT public.submit_storypros_family_answers(gen_random_uuid(),'GB',
       ARRAY['Prefer not to answer'],ARRAY['Teacher or school'],'');""") == "t"

    # A corrupt prior file must leave the queued row intact. Undo the fault
    # injection before testing a successful retry and an empty refresh.
    run("""
    BEGIN;
    UPDATE family_reporting.books SET file_bytes = ''::bytea;
    DO $$ BEGIN
      BEGIN
        PERFORM family_reporting.flush();
        RAISE EXCEPTION 'Unexpected success';
      EXCEPTION WHEN OTHERS THEN
        ASSERT SQLERRM='Unexpected workbook layout';
      END;
      ASSERT (SELECT count(*) FROM family_reporting.inbox)=1;
    END $$;
    ROLLBACK;
    SELECT family_reporting.flush();
    SELECT family_reporting.flush();
    """)
    download = "SELECT public.storypros_family_workbook(1)->>'file'"
    data = b64decode(run(reader + download))
    with ZipFile(BytesIO(data)) as archive:
        assert archive.testzip() is None
        xml = b"".join(archive.read(path) for path in archive.namelist())
        assert all(item.encode() not in xml for item in (PARENT, READER, RECEIPT, "@"))
    sheet = load_workbook(BytesIO(data)).active
    assert sheet.freeze_panes == "A3" and sheet.auto_filter.ref == "A2:D4"
    assert list(sheet.values)[2:] == [
        ("Canada", "ADHD\nDyslexia", "Private Facebook group\nOther", "Books & music"),
        ("United Kingdom", "Prefer not to answer", "Teacher or school", ""),
    ]
    run(f"UPDATE auth.users SET email_confirmed_at=NULL WHERE id='{READER}'")
    assert run(reader + download) == ""
    print("PASS  Private XLSX, schedule, retries, rollback, multiple selections and verified reader")


def main():
    with tempfile.TemporaryDirectory() as socket:
        data = socket + "/data"
        subprocess.run(["initdb", "-D", data, "-U", "postgres", "-A", "trust",
                        "--no-locale", "-E", "UTF8"], check=True, stdout=subprocess.DEVNULL)
        opts = (f"-k {socket} -h '' -c shared_preload_libraries=pg_cron "
                "-c cron.database_name=postgres -c cron.use_background_workers=on "
                "-c cron.launch_active_jobs=off")
        ctl = ["pg_ctl", "-D", data, "-w"]
        subprocess.run(ctl + ["-l", socket + "/log", "-o", opts, "start"], check=True)
        try:
            def run(sql):
                return subprocess.run(
                    ["psql", "-XAtq", "-h", socket, "-U", "postgres", "-d", "postgres",
                     "-v", "ON_ERROR_STOP=1"],
                    input=sql, text=True, stdout=subprocess.PIPE, check=True,
                ).stdout.strip()

            test_report(run)
        finally:
            subprocess.run(ctl + ["stop"], check=True)


if __name__ == "__main__":
    main()
