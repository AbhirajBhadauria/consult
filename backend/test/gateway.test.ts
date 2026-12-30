import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createClient } from "@supabase/supabase-js";
import { createApp } from "../src/app.js";

test("Express health, Supabase auth/data gateway, access controls and error propagation", async () => {
  const upstream = express();
  upstream.use(express.json());
  upstream.post("/auth/v1/otp", (req, res) => {
    assert.equal(req.get("apikey"), "sb_publishable_test");
    assert.equal(req.get("authorization"), undefined);
    assert.equal(req.body.email, "test@example.com");
    res.json({});
  });
  upstream.post("/auth/v1/recover", (_req,res) => res.status(500).json({message:"Email service unavailable",code:"unexpected_failure"}));
  upstream.get("/auth/v1/health", (_req,res) => res.json({status:"ok"}));
  upstream.get("/rest/v1/profiles", (req,res) => {
    if (req.query.limit !== "0") {
      assert.equal(req.get("authorization"),"Bearer user-token");
      res.set("Content-Range","0-0/1");
      return res.json([{id:"example"}]);
    }
    return res.json([]);
  });
  upstream.post("/rest/v1/rpc/get_questions", (req,res) => {
    assert.equal(req.get("authorization"),"Bearer user-token");
    res.json([{id:"question"}]);
  });
  const discoverArgs = {
    p_feed: "like_you", p_sort: "discussed", p_limit: 21,
    p_offset: 20, p_search: "returns", p_saved_ids: null,
  };
  upstream.post("/rest/v1/rpc/get_discover_questions", (req,res) => {
    assert.equal(req.get("authorization"), "Bearer user-token");
    assert.deepEqual(req.body, discoverArgs);
    res.json([{id:"discover-question", answer_count: 5}]);
  });
  const start = (app: express.Express) => new Promise<ReturnType<typeof app.listen>>(resolve => {
    const server = app.listen(0,"127.0.0.1",()=>resolve(server));
  });
  const address = (server: Awaited<ReturnType<typeof start>>) => "http://127.0.0.1:" + (server.address() as {port:number}).port;
  const remote = await start(upstream);
  const local = await start(createApp({port:0,frontendOrigin:"http://localhost:5173",supabaseUrl:address(remote),supabaseKey:"sb_publishable_test"}));
  try {
    const base = address(local);
    assert.equal((await fetch(base+"/api/health")).status,200);
    assert.equal((await fetch(base+"/api/health/supabase")).status,200);
    const client = createClient(base+"/supabase","consult-proxy-public",{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const {error} = await client.auth.signInWithOtp({email:"test@example.com"});
    assert.equal(error,null);
    const recover = await client.auth.resetPasswordForEmail("test@example.com");
    assert.equal(recover.error?.status,500);
    const userClient = createClient(base+"/supabase","consult-proxy-public",{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{headers:{Authorization:"Bearer user-token"}}});
    const profile = await userClient.from("profiles").select("id");
    assert.deepEqual(profile.data,[{id:"example"}]);
    const questions = await userClient.rpc("get_questions");
    assert.deepEqual(questions.data,[{id:"question"}]);
    const discover = await userClient.rpc("get_discover_questions", discoverArgs);
    assert.deepEqual(discover.data, [{id:"discover-question", answer_count: 5}]);
    assert.equal((await fetch(base+"/supabase/rest/v1/rpc/get_discover_questions", {
      method:"POST", headers:{"content-profile":"consult_private","content-type":"application/json"},
      body:JSON.stringify(discoverArgs),
    })).status,403);
    assert.equal((await fetch(base+"/supabase/auth/v1/admin/users")).status,404);
    assert.equal((await fetch(base+"/supabase/rest/v1/rpc/unknown",{method:"POST"})).status,404);
    assert.equal((await fetch(base+"/api/ai/improve",{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,401);
    const preflight = await fetch(base+"/supabase/auth/v1/otp",{method:"OPTIONS",headers:{Origin:"http://localhost:5173","Access-Control-Request-Method":"POST"}});
    assert.equal(preflight.headers.get("access-control-allow-origin"),"http://localhost:5173");
  } finally {
    await Promise.all([new Promise<void>(r=>local.close(()=>r())),new Promise<void>(r=>remote.close(()=>r()))]);
  }
});
