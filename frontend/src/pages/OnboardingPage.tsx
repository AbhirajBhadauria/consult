import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "@/lib/routing";
import PageShell from "@/components/PageShell";

export default function Page() {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("");
  const [otherPlatforms, setOtherPlatforms] = useState<string[]>([]);
  const [businessName,setBusinessName]=useState("");
  const [region,setRegion]=useState("");
  const [monthlyOrders,setMonthlyOrders]=useState("");
  const [city,setCity]=useState("");
  const [expertise,setExpertise]=useState("");
  const [saving,setSaving]=useState(false);
  const [category, setCategory] = useState("");
  const [experience, setExperience] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const platforms = [
    "Meesho",
    "Amazon",
    "Flipkart",
    "Shopify",
    "Other", "Myntra", "Instagram", "Own Website",
  ];

  const progress =
    [name.trim(), platform, category, experience]
      .filter(Boolean).length * 25;

  const inputStyle =
    "mt-2 w-full rounded-xl border border-gray-300 bg-white p-4 text-gray-900 outline-none focus:border-green-600";

  useEffect(()=>{
    let active=true;
    async function load(){
      const {data:{user}}=await supabase.auth.getUser();
      if(!user||!active)return;
      const {data}=await supabase.from("profiles").select("*").eq("id",user.id).maybeSingle();
      if(!active||!data)return;
      setName(data.full_name||"");setPlatform(data.platform||"");setCategory(data.category||"");
      setExperience(data.experience_band||"");setAnonymous(data.default_identity!=="public");
      setBusinessName(data.business_name||"");setRegion(data.business_region||"");setMonthlyOrders(data.monthly_orders||"");
      setCity(data.city||"");setExpertise((data.expertise||[]).join(", "));
      setOtherPlatforms((data.platforms||[]).filter((p:string)=>p!==data.platform));
    }
    void load();return ()=>{active=false};
  },[]);
  async function saveProfile() {
    if (saving) return;
    if (progress !== 100) {setError("Please complete all required fields.");return;}
    setSaving(true);setError("");
    try {
      const {data:{user}}=await supabase.auth.getUser();
      if(!user)throw Error("Please log in using your verified email.");
      const {error}=await supabase.rpc("save_seller_profile",{
        p_full_name:name.trim(),p_platforms:[...new Set([platform,...otherPlatforms])],p_category:category,
        p_experience:experience,p_default_identity:anonymous?"anonymous":"public",
        p_business_name:businessName.trim()||null,p_region:region||null,p_monthly_orders:monthlyOrders.trim()||null,
        p_city:city.trim()||null,p_expertise:expertise.split(",").map(x=>x.trim()).filter(Boolean).slice(0,10),
      });
      if(error)throw Error(error.message);
      setSaved(true);
    }catch(e){setError(e instanceof Error?e.message:"Unable to save your profile.");}
    finally{setSaving(false);}
  }

  return (
    <PageShell title="Seller Profile">
      <div className="space-y-6 text-gray-900">

        {/* Hero Banner */}

        <section className="relative overflow-hidden rounded-3xl bg-[#102e25] p-8 text-white">

          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-400/20 blur-3xl" />

          <div className="relative">

            <span className="text-xs font-bold tracking-widest text-lime-300">
              CONSULT COMMUNITY
            </span>

            <h2 className="mt-4 text-4xl font-bold">
              Build your
              <span className="block text-lime-300">
                seller identity.
              </span>
            </h2>

            <p className="mt-4 text-sm text-green-100">
              Personalize your experience and connect
              with other online sellers.
            </p>

            <div className="mt-8 flex justify-between text-sm">
              <span>Profile completion</span>
              <span className="font-bold text-lime-300">
                {progress}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-lime-300 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

          </div>

        </section>

        {saved ? (

          <section className="rounded-3xl border border-gray-200 bg-white p-10 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-lime-200 text-4xl text-green-900">
              ✓
            </div>

            <h2 className="mt-5 text-3xl font-bold">
              Profile completed!
            </h2>

            <p className="mt-3 text-gray-500">
              Your seller profile is saved securely.
            </p>

            <Link
              href="/home"
              className="mt-6 inline-block rounded-xl bg-[#102e25] px-6 py-4 font-bold text-white"
            >
              Go to Dashboard →
            </Link>

            <button
              type="button"
              onClick={() => setSaved(false)}
              className="mx-auto mt-4 block text-sm text-green-700"
            >
              Edit Profile
            </button>
            <Link href="/seller-tools" className="mt-4 block text-sm text-green-700">Seller tools and verification</Link>

          </section>

        ) : (

          <div className="grid gap-6 lg:grid-cols-3">

            <div className="space-y-5 lg:col-span-2">

              {/* Personal Details */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Personal Information
                </h3>

                <div className="mt-5 flex items-center gap-4">

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-200 text-2xl font-bold text-green-900">
                    {name.trim().slice(0, 2).toUpperCase() || "AS"}
                  </div>

                  <div>
                    <p className="font-bold">
                      {name || "Your Name"}
                    </p>
                    <p className="text-sm text-gray-500">
                      Consult Seller
                    </p>
                  </div>

                </div>

                <label
                  htmlFor="name"
                  className="mt-6 block text-sm font-bold"
                >
                  Display Name
                </label>

                <input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className={inputStyle}
                />

              </section>

              {/* Marketplace */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Where do you sell?
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Select your primary marketplace.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

                  {platforms.map((item) => (

                    <button
                      key={item}
                      type="button"
                      aria-pressed={platform === item}
                      onClick={() => setPlatform(item)}
                      className={`rounded-xl border-2 p-4 text-left transition-all hover:-translate-y-1 ${
                        platform === item
                          ? "border-green-600 bg-lime-100"
                          : "border-gray-200 hover:border-green-500"
                      }`}
                    >

                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-xl font-bold text-green-900">
                        {item.charAt(0)}
                      </div>

                      <p className="mt-3 text-sm font-bold">
                        {item}
                        {platform === item ? " ✓" : ""}
                      </p>

                    </button>

                  ))}

                </div>

              </section>

              {/* Business Details */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Business Details
                </h3>

                <label
                  htmlFor="category"
                  className="mt-5 block text-sm font-bold"
                >
                  Product Category
                </label>

                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select category</option>
                  <option>Fashion and Clothing</option>
                  <option>Electronics</option>
                  <option>Beauty and Personal Care</option>
                  <option>Home and Kitchen</option>
                  <option>Accessories</option>
                  <option>Other</option>
                </select>

                <label
                  htmlFor="experience"
                  className="mt-5 block text-sm font-bold"
                >
                  Selling Experience
                </label>

                <select
                  id="experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select experience</option>
                  <option>Just getting started</option>
                  <option>Less than 1 year</option>
                  <option>1-3 years</option>
                  <option>More than 3 years</option>
                </select>

              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-6 space-y-3">
                <h3 className="text-xl font-bold">Additional business context (optional)</h3>
                <label className="block text-sm">Additional marketplaces</label>
                <div className="flex flex-wrap gap-2">{platforms.filter(x=>x!==platform).map(x=><label key={x} className="flex gap-1 text-sm"><input type="checkbox" checked={otherPlatforms.includes(x)} onChange={e=>setOtherPlatforms(old=>e.target.checked?[...old,x]:old.filter(v=>v!==x))}/>{x}</label>)}</div>
                <label className="block text-sm">Private business name<input className={inputStyle} maxLength={120} value={businessName} onChange={e=>setBusinessName(e.target.value)}/></label>
                <label className="block text-sm">Private city<input className={inputStyle} maxLength={100} value={city} onChange={e=>setCity(e.target.value)}/></label>
                <label className="block text-sm">Public region<select className={inputStyle} value={region} onChange={e=>setRegion(e.target.value)}><option value="">Not shared</option>{["North India","South India","East India","West India","Central India","North East India"].map(x=><option key={x}>{x}</option>)}</select></label>
                <label className="block text-sm">Monthly orders (shown only as a range)<input className={inputStyle} maxLength={30} value={monthlyOrders} onChange={e=>setMonthlyOrders(e.target.value)} /></label>
                <label className="block text-sm">Expertise topics, comma separated<input className={inputStyle} maxLength={300} value={expertise} onChange={e=>setExpertise(e.target.value)}/></label>
              </section>
              {/* Privacy */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <div className="flex items-center justify-between gap-4">

                  <div>
                    <h3 className="font-bold">
                      Anonymous Profile
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      Hide your name in the profile preview.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-label="Anonymous profile"
                    aria-checked={anonymous}
                    onClick={() => setAnonymous(!anonymous)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      anonymous
                        ? "bg-green-700"
                        : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform ${
                        anonymous
                          ? "translate-x-5"
                          : "translate-x-0"
                      }`}
                    />
                  </button>

                </div>

              </section>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={()=>void saveProfile()}
                disabled={saving}
                className="w-full rounded-xl bg-[#102e25] p-4 font-bold text-white transition-all hover:bg-green-800 active:scale-95"
              >
                {saving?"Saving…":"Complete Profile →"}
              </button>

              <Link href="/seller-tools" className="block text-center text-sm text-green-700">Seller tools and verification</Link>

            </div>

            {/* Profile Preview */}

            <aside className="space-y-5">

              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">

                <div className="bg-[#102e25] p-6 text-xs font-bold text-lime-300">
                  LIVE PROFILE PREVIEW
                </div>

                <div className="p-6">

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-200 text-2xl font-bold text-green-900">
                    {anonymous
                      ? "AS"
                      : name.slice(0, 2).toUpperCase() || "S"}
                  </div>

                  <h3 className="mt-4 text-xl font-bold">
                    {anonymous
                      ? "Anonymous Seller"
                      : name || "Your Name"}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    {category || "Product category"}
                  </p>

                  <div className="mt-5 inline-block rounded-lg bg-green-100 px-3 py-2 text-xs font-bold text-green-800">
                    {platform || "Marketplace"}
                  </div>

                  <div className="mt-5 border-t border-gray-200 pt-5">

                    <p className="text-xs text-gray-500">
                      EXPERIENCE
                    </p>

                    <p className="mt-2 text-sm font-bold">
                      {experience || "Not selected"}
                    </p>

                  </div>

                </div>

              </section>

              <section className="rounded-2xl bg-[#102e25] p-6 text-white">

                <span className="text-3xl text-lime-300">
                  ✦
                </span>

                <h3 className="mt-3 text-xl font-bold">
                  Grow together.
                </h3>

                <div className="mt-5 space-y-3 text-sm text-green-100">
                  <p>✓ Discover seller discussions</p>
                  <p>✓ Learn from experienced sellers</p>
                  <p>✓ Explore business insights</p>
                  <p>✓ Connect with the community</p>
                </div>

              </section>

            </aside>

          </div>

        )}

      </div>
    </PageShell>
  );
}
