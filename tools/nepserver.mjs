/* Vestigia – de echte databasefuncties, maar lokaal en met nepspelers. Praat nooit met Supabase.
   Bouwt de database met tools/testomgeving.mjs --lokaal uit de privérepo Vestigia-database (naast deze map, of in VESTIGIA_DB) en
   beantwoordt /rest/v1/rpc/… zoals de app dat verwacht. De klok van de database loopt mee met die van het spel (klok()).
   Nodig: een lokale Postgres 16 met psql; in een cloudsessie van Claude staat hij er al. */
import { execFileSync, execFile, spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { ROOT } from "./laad.mjs";

const DBNAAM = "vestigia_omgeving", q = s => "'" + String(s).replace(/'/g, "''") + "'";
export const dbRepo = () => process.env.VESTIGIA_DB || ["Vestigia-database", "vestigia-database"].map(x => path.join(ROOT, "..", x)).find(p => fs.existsSync(p));
const basis = ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DBNAAM];
const sql = tekst => execFileSync("psql", basis, { input: tekst, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1 << 27 }).trim();
const sqlA = tekst => new Promise((goed, mis) => { const p = execFile("psql", [...basis, "-v", "VERBOSITY=verbose"], { maxBuffer: 1 << 27 }, (e, uit, err) => e ? mis(new Error(err)) : goed(uit.trim())); p.stdin.end(tekst); });

export async function nepserver(datum){
  const repo = dbRepo();
  if (!repo) throw new Error("Vestigia-database niet gevonden: zet hem naast deze map of geef VESTIGIA_DB mee");
  if (/supabase/i.test(process.env.PGHOST || "")) throw new Error("PGHOST wijst naar Supabase; dit hoort alleen lokaal");
  if (spawnSync("psql", ["-d", "postgres", "-c", "select 1"]).status){          // verse cloudsessie: aanzetten en een rol voor deze gebruiker
    spawnSync("service", ["postgresql", "start"]); await new Promise(r => setTimeout(r, 2500));
    if (process.getuid && process.getuid() === 0) spawnSync("su", ["postgres", "-c", "createuser -s root"]);
  }
  execFileSync("node", [path.join(repo, "tools/testomgeving.mjs"), "--lokaal"], { stdio: ["ignore", "ignore", "pipe"] });
  /* eigen klok: elke now() in functies en standaardwaarden wordt nep.nu() */
  sql(`create schema nep; grant usage on schema nep to public;
    create table nep.klok(basis timestamptz, gezet timestamptz); insert into nep.klok values (now(), clock_timestamp()); grant select on nep.klok to public;
    create function nep.nu() returns timestamptz language sql stable as $$ select basis + (clock_timestamp() - gezet) from nep.klok $$;
    do $do$ declare r record; d text; begin
      for r in select p.oid from pg_proc p join pg_language l on l.oid = p.prolang where p.pronamespace = 'public'::regnamespace and l.lanname in ('sql', 'plpgsql') and p.prokind = 'f' and p.prosrc ~* '\\m(now\\(\\)|current_date|clock_timestamp\\(\\))' loop
        d := pg_get_functiondef(r.oid);
        d := regexp_replace(d, '\\m(pg_catalog\\.)?(now|clock_timestamp)\\(\\)', 'nep.nu()', 'gi'); d := regexp_replace(d, '\\mcurrent_date\\M', '(nep.nu()::date)', 'gi');
        execute d;
      end loop;
      for r in select c.relname, a.attname, pg_get_expr(x.adbin, x.adrelid) e from pg_attrdef x join pg_class c on c.oid = x.adrelid join pg_attribute a on a.attrelid = c.oid and a.attnum = x.adnum
        where c.relnamespace = 'public'::regnamespace and pg_get_expr(x.adbin, x.adrelid) ~ 'now\\(\\)' and a.attgenerated = '' loop
        execute format('alter table public.%I alter %I set default %s', r.relname, r.attname, replace(r.e, 'now()', 'nep.nu()'));
      end loop;
      if to_regclass('testomgeving.inlogcodes') is not null then alter table testomgeving.inlogcodes alter op set default nep.nu(); end if;      -- inlogcodes verlopen op dezelfde klok
      end $do$;`);
  const functies = JSON.parse(sql(`select json_agg(json_build_object('n', p.proname, 'set', p.proretset, 'ret', format_type(p.prorettype, null), 'rij', t.typtype in ('c', 'p') and p.prorettype <> 'void'::regtype,
      'weg', p.pronargdefaults, 'args', (select json_agg(json_build_object('n', p.proargnames[i], 't', format_type(p.proargtypes[i - 1], null)) order by i) from generate_series(1, p.pronargs) i)))
    from pg_proc p join pg_type t on t.oid = p.prorettype where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')`));
  const s = {
    /* "goed" · "stil" (geen antwoord) · "500" · "503" · "kwijt" (wel verwerkt, antwoord komt niet aan). Ook per functie: s.per.save_progress = "stil" */
    stand: "goed", per: {}, log: [],
    klok: d => sql(`update nep.klok set basis = ${q(new Date(d).toISOString())}, gezet = clock_timestamp();`),
    sql,
    async rpc(fn, body = {}){
      const namen = Object.keys(body), f = functies.find(x => { const a = x.args || []; return x.n === fn && namen.every(n => a.some(y => y.n === n)) && a.slice(0, a.length - x.weg).every(y => namen.includes(y.n)); });
      if (!f) return [404, { code: "PGRST202", message: `Functie ${fn}(${namen.join(", ")}) bestaat niet voor de app` }];
      const lit = (v, t) => v === null || v === undefined ? "null" : /^jsonb?$/.test(t) ? `${q(JSON.stringify(v))}::${t}`
        : t.endsWith("[]") ? `(select coalesce(array_agg(e), '{}') from jsonb_array_elements_text(${q(JSON.stringify(v))}::jsonb) e)::${t}` : `${q(typeof v === "object" ? JSON.stringify(v) : v)}::${t}`;
      const roep = `public.${fn}(${namen.map(n => `${n} => ${lit(body[n], f.args.find(a => a.n === n).t)}`).join(", ")})`;
      const vraag = f.ret === "void" ? `select ${roep}` : f.set ? (f.rij ? `select coalesce(jsonb_agg(to_jsonb(t)), '[]') from ${roep} t` : `select coalesce(jsonb_agg(to_jsonb(t.v)), '[]') from ${roep} t(v)`) : `select to_jsonb(${roep})`;
      try { const uit = await sqlA(`set role anon; ${vraag};`); return [200, f.ret === "void" || !uit ? null : JSON.parse(uit)]; }
      catch(e){ const m = e.message.match(/(?:ERROR|FATAL):\s+(\w{5}): (.*)/) || [, "XX000", e.message.split("\n")[0]]; return [400, { code: m[1], message: m[2] }]; }
    },
    async route(r){
      const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, req = r.request();
      if (req.method() === "OPTIONS") return r.fulfill({ status: 200, headers: kop, body: "" });
      const fn = (req.url().split("/rpc/")[1] || "").split("?")[0], stand = s.per[fn] || s.stand;
      if (stand === "stil") return r.abort("internetdisconnected");
      if (/^5/.test(stand)) return r.fulfill({ status: +stand, headers: kop, contentType: "application/json", body: '{"message":"storing"}' });
      if (!fn) return r.fulfill({ status: 200, headers: kop, body: "{}" });
      const [status, data] = await s.rpc(fn, req.postDataJSON() || {});
      s.log.push({ fn, status, fout: status >= 400 ? data.message : undefined });
      if (stand === "kwijt") return r.abort("connectionreset");
      return r.fulfill({ status, headers: kop, contentType: "application/json", body: data === null ? "null" : JSON.stringify(data) }).catch(() => {});
    }
  };
  s.klok(datum); return s;
}
