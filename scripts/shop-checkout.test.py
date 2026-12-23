"""Exercise checkout on a temporary socket-only PostgreSQL cluster, never the app DB."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import tempfile

MIGRATION = Path(__file__).resolve().parents[1] / "drizzle/migrations/0007_storypros_village_shop.sql"
CHILD = "00000000-0000-4000-8000-000000000001"
PARENT = "00000000-0000-4000-8000-000000000002"
OTHER = "00000000-0000-4000-8000-000000000003"


def exercise(run):
    run(f"""
        CREATE ROLE anon;
        CREATE ROLE authenticated;
        CREATE ROLE service_role BYPASSRLS;
        CREATE SCHEMA auth;
        CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
          SELECT current_setting('request.jwt.claim.sub', true)::uuid
        $$;
        CREATE TABLE children (id uuid PRIMARY KEY, profile_id uuid);
        CREATE TABLE coins_ledger (child_id uuid, amount int, reason text);
        CREATE TABLE owned_collectibles (child_id uuid, collectible_id text, UNIQUE(child_id, collectible_id));
        CREATE TABLE story_completions (child_id uuid, story_id text);
        GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
        GRANT SELECT ON children TO authenticated;
        INSERT INTO children VALUES ('{CHILD}','{PARENT}');
        INSERT INTO coins_ledger VALUES ('{CHILD}',60,'earned');
        INSERT INTO owned_collectibles VALUES ('{CHILD}','plane-sunset');
    """)
    run(MIGRATION.read_text())
    run("""DO $$ BEGIN
        ASSERT NOT has_function_privilege('anon','public.storypros_shop_checkout(uuid,uuid,text,text,int,boolean,text[])','EXECUTE');
        ASSERT NOT has_function_privilege('authenticated','public.storypros_shop_checkout(uuid,uuid,text,text,int,boolean,text[])','EXECUTE');
        ASSERT NOT has_table_privilege('authenticated','public.storypros_outfit','INSERT');
        ASSERT NOT has_table_privilege('anon','public.storypros_outfit','SELECT');
    END $$;""")
    server = "SET ROLE service_role;"
    call = f"SELECT * FROM public.storypros_shop_checkout('{PARENT}','{CHILD}',"
    buy = call + "'outfit:plum','Tops',25,true,'{}');"
    assert run(server + buy.replace("true", "false")) == "f|60"
    assert run(server + call + "'plane-sunset','',100,true,'{}');") == "t|60"
    run(server + "DO $$ BEGIN PERFORM * FROM " + buy.split(" FROM ")[1].replace(PARENT, OTHER)
        + " RAISE EXCEPTION 'wrong parent allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;")
    # A rejected outfit must roll back both ledger and ownership writes.
    run(server + "DO $$ BEGIN PERFORM * FROM " + buy.split(" FROM ")[1].replace("Tops", "Invalid")
        + " RAISE EXCEPTION 'bad slot'; EXCEPTION WHEN check_violation THEN NULL; END $$;")
    assert run("SELECT count(*) FROM owned_collectibles; SELECT sum(amount) FROM coins_ledger;") == "1\n60"
    with ThreadPoolExecutor(4) as pool:
        assert list(pool.map(run, [server + buy] * 4)) == ["t|35"] * 4
        # Only one of two different 30-coin purchases fits.
        results = pool.map(run, [server + call + f"'outfit:{item}','Tops',30,true,'{{}}');"
                                 for item in ["jersey", "coral"]])
        assert sorted(results) == ["f|5", "t|5"]
    assert run(server + buy) == "t|5"
    assert run(server + call + "'outfit:sun','Tops',0,false,'{}');") == "t|5"
    wings = call + "'outfit:storybookWings','Extras',450,false,'{one,two}');"
    assert run(server + wings) == "f|5"
    run(f"INSERT INTO story_completions VALUES ('{CHILD}','one'),('{CHILD}','two');")
    assert run(server + wings) == "t|5"
    assert run("SELECT count(*) FROM coins_ledger; SELECT count(*) FROM owned_collectibles;") == "3\n4"
    for user, count in [(PARENT, "2"), (OTHER, "0")]:
        assert run(f"SET ROLE authenticated; SET request.jwt.claim.sub='{user}';"
                   " SELECT count(*) FROM storypros_outfit;") == count
    print("PASS  Atomic spend, retries, concurrent checkouts, child access, outfit, earned wings")
def main():
    with tempfile.TemporaryDirectory() as socket:
        data = socket + "/data"
        subprocess.run(["initdb", "-D", data, "-U", "postgres", "-A", "trust",
                        "--no-locale", "-E", "UTF8"], check=True, stdout=subprocess.DEVNULL)
        opts = f"-k {socket} -h ''"
        ctl = ["pg_ctl", "-D", data, "-w"]
        subprocess.run(ctl + ["-l", socket + "/log", "-o", opts, "start"], check=True)
        try:
            def run(sql):
                return subprocess.run(
                    ["psql", "-XAtq", "-h", socket, "-U", "postgres", "-d", "postgres",
                     "-v", "ON_ERROR_STOP=1"],
                    input=sql, text=True, stdout=subprocess.PIPE, check=True,
                ).stdout.strip()

            exercise(run)
        finally:
            subprocess.run(ctl + ["stop"], check=True)


if __name__ == "__main__":
    main()
