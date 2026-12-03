import { useState, useEffect } from "react";
import { TRANSLATIONS } from "./translations";
import "./App.css";
import { jsPDF } from "jspdf";

const API_URL = "http://localhost:8080/api/users";
const PRICING_API = "http://localhost:8080/api/pricing";
const STORE_API = "http://localhost:8080/api/store";
const ORDERS_API = "http://localhost:8080/api/orders";
const STOCK_MAP_KEY = "bloompathProductStock";

function isValid10DigitPhone(phoneValue) {
    const digitsOnly = String(phoneValue || "").replace(/\D/g, "");
    return /^\d{10}$/.test(digitsOnly);
}

function safeGetEmail(userObj) {
    if (!userObj || typeof userObj !== "object") return "";
    const raw = userObj.email || userObj.userEmail || "";
    return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

function safeReadArray(storageKey) {
    try {
        const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
        return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === "object") : [];
    } catch {
        return [];
    }
}

function readStockMap() {
    try { return JSON.parse(localStorage.getItem(STOCK_MAP_KEY) || "{}"); } catch { return {}; }
}

function writeStockMap(map) {
    localStorage.setItem(STOCK_MAP_KEY, JSON.stringify(map));
}

function isProductInStock(item) {
    const stockMap = readStockMap();
    const key = item?.id != null ? String(item.id) : "";
    if (key && Object.prototype.hasOwnProperty.call(stockMap, key)) return Boolean(stockMap[key]);
    if (typeof item?.inStock === "boolean") return item.inStock;
    if (typeof item?.available === "boolean") return item.available;
    if (typeof item?.stockStatus === "string") return item.stockStatus.toUpperCase() !== "OUT_OF_STOCK";
    return true;
}

const DEFAULT_QUESTIONS = [
    {
        id: 1,
        askerName: "Platform Guide",
        askerEmail: "support@bloompath.lk",
        question: "What is BloomPath and how does it help women-led businesses?",
        answer: "BloomPath helps women entrepreneurs calculate fair product pricing, launch an online store, manage customer orders, and track financial reports in one workspace.",
        status: "Answered",
    },
    {
        id: 2,
        askerName: "Platform Guide",
        askerEmail: "support@bloompath.lk",
        question: "How does the Smart Pricing Calculator work?",
        answer: "Enter your raw materials, packaging, labor, and overhead costs along with your target profit margin to see your recommended selling price and estimated monthly profit.",
        status: "Answered",
    },
    {
        id: 3,
        askerName: "Platform Guide",
        askerEmail: "support@bloompath.lk",
        question: "How do I get a response to a specific question I ask?",
        answer: "Submit your question below. Our Admin team reviews incoming questions in the Admin Dashboard and posts responses directly.",
        status: "Answered",
    },
];

function EyeIcon() {
    return (
        <svg className="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function BusinessGuidelineSection({ lang = "en" }) {
    const isSi = lang === "si";
    const [activeTab, setActiveTab] = useState("start");
    const [downloadedMsg, setDownloadedMsg] = useState("");

    const guideSections = [
        {
            id: "start",
            icon: "🚀",
            title: isSi ? "1. ව්‍යාපාරයක් ආරම්භ කිරීම (How to Start)" : "1. Starting Your Business",
            summary: isSi ? "අඩු ප්‍රාග්ධනයකින්, නිවැරදි සැලැස්මක් ඇතිව ව්‍යාපාරය ආරම්භ කරන පියවර." : "Step-by-step foundation to launch a sustainable business with low initial capital.",
            points: isSi
                ? [
                    "වෙළඳපොළ අවශ්‍යතාව හඳුනාගන්න: ඔබේ ප්‍රදේශයේ හෝ online පාරිභෝගිකයන්ට ඇති ගැටලුවකට විසඳුමක් ලෙස භාණ්ඩය/සේවාව තෝරන්න.",
                    "කුඩාවට පටන් ගන්න (Start Small / MVP): එකවර විශාල තොග හදන්නේ නැතුව, පාරිභෝගික ප්‍රතිචාර බැලීමට කුඩා කණ්ඩායමකින් (Small Batch) ආරම්භ කරන්න.",
                    "ව්‍යාපාර නාමය සහ අනන්‍යතාව: මතක හිටින නමක්, පැහැදිලි logo එකක්, සහ BloomPath Online Storefront එකක් සකසා ගන්න.",
                    "පුද්ගලික මුදල් සහ ව්‍යාපාර මුදල් වෙන් කරන්න: ව්‍යාපාරයට වෙනම බැංකු ගිණුමක් හෝ සටහන් පොතක් තබාගන්න.",
                ]
                : [
                    "Validate Market Demand: Choose a product or service that solves a real need for local or online buyers.",
                    "Start Lean (Small Batch): Avoid heavy upfront inventory; launch with a small batch and test customer feedback.",
                    "Build Brand Identity: Pick a memorable store name, clear product photos, and set up your BloomPath Online Storefront.",
                    "Separate Personal & Business Money: Keep a dedicated bank account or ledger from Day 1.",
                ],
        },
        {
            id: "profit",
            icon: "💰",
            title: isSi ? "2. නිවැරදිව ලාභ ලැබීම (Pricing & Profit)" : "2. Making Consistent Profit",
            summary: isSi ? "පාඩු නොවී, සැඟවුණු වියදම් පවා ආවරණය වන පරිදි මිල නියම කරන ආකාරය." : "How to price products accurately so every hidden cost is covered and margins stay healthy.",
            points: isSi
                ? [
                    "සියලුම වියදම් ගණනය කරන්න: අමුද්‍රව්‍ය (Raw Materials), ඇසුරුම් (Packaging), ඔබේ ශ්‍රමය (Labor), සහ විදුලිය/ප්‍රවාහන වියදම් (Overhead) එකතු කරන්න.",
                    "Smart Pricing Calculator භාවිතා කරන්න: අවම වශයෙන් 25%–40% ලාභ ආන්තිකයක් (Profit Margin) තබා විකුණුම් මිල තීරණය කරන්න.",
                    "Delivery Fee වෙන්ව තබන්න: භාණ්ඩයේ ලාභයෙන් බෙදාහැරීමේ ගාස්තු ගෙවන්න එපා; Storefront එකේ Delivery Fee එක වෙනම ඇතුළත් කරන්න.",
                    "Bundle Offers සාදන්න: භාණ්ඩ 2ක් හෝ 3ක් එකට (Combo Pack) විකිණීමෙන් එක් ඇණවුමකින් ලැබෙන ලාභය වැඩි කරගන්න.",
                ]
                : [
                    "Calculate True Unit Cost: Include raw materials, packaging, your own labor time, and utilities/overhead.",
                    "Use the Smart Pricing Calculator: Apply a healthy 25%–40% profit margin before setting your selling price.",
                    "Keep Delivery Fees Separate: Never absorb courier costs out of product profit; set a clear Store Delivery Fee.",
                    "Create Value Bundles: Offer 2-in-1 or 3-in-1 gift sets to increase average order value.",
                ],
        },
        {
            id: "sustain",
            icon: "🛡️",
            title: isSi ? "3. ස්ථාවරව පවත්වාගෙන යාම (Consistency)" : "3. Sustaining & Staying Consistent",
            summary: isSi ? "පාරිභෝගික විශ්වාසය දිනාගෙන ව්‍යාපාරය දිගටම සාර්ථකව පවත්වාගෙන යන ක්‍රම." : "Habits and systems that build customer trust and keep cash flow steady month after month.",
            points: isSi
                ? [
                    "ගුණාත්මකභාවය (Quality) එකම මට්ටමක තබාගන්න: පළමු ඇණවුමට දුන් ප්‍රමිතියම සෑම ඇණවුමකටම ලබා දෙන්න.",
                    "ඉක්මන් ප්‍රතිචාර සහ සන්නිවේදනය: ඇණවුමක් ලැබුණු වහාම Order Management හරහා Confirm කර රිසිට්පත යවන්න.",
                    "Emergency Reserve Fund: මාසික ලාභයෙන් 15%–20%ක් ව්‍යාපාරයේ හදිසි අවශ්‍යතා සහ අමුද්‍රව්‍ය මිලදී ගැනීම් සඳහා ඉතිරි කරන්න.",
                    "පාරිභෝගික ප්‍රතිචාර (Feedback) ලබාගන්න: භාණ්ඩය ලැබුණු පසු පාරිභෝගිකයාගෙන් අදහස් විමසා අඩුපාඩු සකසා ගන්න.",
                ]
                : [
                    "Maintain Consistent Quality: Deliver the exact same quality on the 100th order as on the 1st order.",
                    "Fast Order Confirmation: Confirm incoming orders promptly in Order Management so buyers receive their receipt.",
                    "Build a Cash Buffer: Reinvest or save 15%–20% of monthly net profit for bulk material purchases and emergencies.",
                    "Collect Repeat Customer Feedback: Follow up after delivery to build loyalty and improve packaging or taste/finish.",
                ],
        },
        {
            id: "scale",
            icon: "📈",
            title: isSi ? "4. ව්‍යාපාරය දියුණු කිරීම (Scaling Up)" : "4. Scaling & Growing Your Business",
            summary: isSi ? "කුඩා ව්‍යාපාරය ඊළඟ මට්ටමට (Next Level) ඔසවා තබන උපාය මාර්ග." : "Actionable strategies to expand your reach, streamline operations, and grow revenue.",
            points: isSi
                ? [
                    "Financial Reports විශ්ලේෂණය කරන්න: වැඩියෙන්ම විකිණෙන සහ වැඩිම ලාභයක් ලබා දෙන භාණ්ඩ හඳුනාගෙන ඒවා ප්‍රවර්ධනය කරන්න.",
                    "Social Media & WhatsApp Marketing: ඔබේ BloomPath Store link එක Facebook, Instagram, TikTok සහ WhatsApp Status හරහා බෙදාගන්න.",
                    "උත්සව සමයන් ඉලක්ක කරන්න: අවුරුදු, නත්තල්, වැලන්ටයින් සහ මව්වරුන්ගේ දිනය වැනි කාලවලට විශේෂ Gift Packs හඳුන්වා දෙන්න.",
                    "තොග මිලට අමුද්‍රව්‍ය ගන්න: ඇණවුම් වැඩි වන විට තොග වෙළඳුන්ගෙන් (Wholesale) අමුද්‍රව්‍ය ගැනීමෙන් නිෂ්පාදන වියදම 15%–25%කින් අඩු කරගන්න.",
                ]
                : [
                    "Track Financial Reports: Identify your top-selling, highest-margin items and focus production on winners.",
                    "Share Your Storefront Link: Promote your BloomPath store link on WhatsApp Status, Instagram Reels, and Facebook.",
                    "Launch Seasonal Gift Editions: Introduce curated packs for Avurudu, Christmas, weddings, and corporate gifting.",
                    "Switch to Wholesale Sourcing: Buy packaging and raw materials in bulk to cut unit costs by 15%–25%.",
                ],
        },
    ];

    const businessIdeas = [
        {
            category: isSi ? "ආහාර සහ බේකරි (Food & Bakery)" : "Food & Bakery",
            idea: isSi ? "Homemade Cupcakes, Custom Bento Cakes, Healthy Granola Bars, හෝ Spice Mixes" : "Homemade Cupcakes, Custom Bento Cakes, Healthy Granola Bars, or Roasted Spice Mixes",
            capital: isSi ? "අඩු ප්‍රාග්ධනය (LKR 5,000 - 15,000)" : "Low Capital (LKR 5,000 - 15,000)",
            margin: "35% - 50%",
        },
        {
            category: isSi ? "රූපලාවණ්‍ය සහ ඖෂධීය (Beauty & Wellness)" : "Beauty & Wellness",
            idea: isSi ? "Herbal Hair Oils, Cold-Process Natural Soaps, Lip Balms, සහ Body Scrubs" : "Herbal Hair Growth Oils, Cold-Process Natural Soaps, Lip Balms, & Body Scrubs",
            capital: isSi ? "මධ්‍යම ප්‍රාග්ධනය (LKR 10,000 - 25,000)" : "Moderate Capital (LKR 10,000 - 25,000)",
            margin: "40% - 60%",
        },
        {
            category: isSi ? "අත්කම් සහ තෑගි (Handmade & Crafts)" : "Handmade & Crafts",
            idea: isSi ? "Scented Soy Candles, Resin Keychains, Macramé Decor, සහ Personalized Gift Boxes" : "Scented Soy Candles, Resin Keychains, Macramé Home Decor, & Personalized Gift Boxes",
            capital: isSi ? "අඩු ප්‍රාග්ධනය (LKR 5,000 - 15,000)" : "Low Capital (LKR 5,000 - 15,000)",
            margin: "40% - 55%",
        },
        {
            category: isSi ? "ඇඳුම් සහ විලාසිතා (Fashion & Apparel)" : "Fashion & Apparel",
            idea: isSi ? "Hand-Painted Tote Bags, Linen Sarees/Tops, Scrunchies, සහ Crochet Accessories" : "Hand-Painted Canvas Tote Bags, Linen Tops, Silk Scrunchies, & Crochet Accessories",
            capital: isSi ? "මධ්‍යම ප්‍රාග්ධනය (LKR 12,000 - 30,000)" : "Moderate Capital (LKR 12,000 - 30,000)",
            margin: "30% - 45%",
        },
    ];

    const currentSection = guideSections.find((s) => s.id === activeTab) || guideSections[0];

    const handleDownloadPdf = () => {
        const doc = new jsPDF({ unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const marginX = 44;
        const maxWidth = pageWidth - marginX * 2;
        let y = 52;

        const ensureSpace = (neededHeight = 24) => {
            if (y + neededHeight > pageHeight - 48) {
                doc.addPage();
                y = 52;
            }
        };

        const addWrappedText = (text, fontSize = 10.5, style = "normal", color = [20, 33, 27], lineHeight = 15, indent = 0) => {
            doc.setFont("helvetica", style);
            doc.setFontSize(fontSize);
            doc.setTextColor(color[0], color[1], color[2]);
            const lines = doc.splitTextToSize(String(text || ""), maxWidth - indent);
            lines.forEach((line) => {
                ensureSpace(lineHeight + 4);
                doc.text(line, marginX + indent, y);
                y += lineHeight;
            });
        };

        // Header banner
        doc.setFillColor(27, 67, 50);
        doc.rect(0, 0, pageWidth, 84, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(255, 255, 255);
        doc.text("BloomPath - Business Growth & Startup Guideline", marginX, 38);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(216, 243, 220);
        doc.text("Practical roadmap for starting, pricing profitably, sustaining, and scaling a business", marginX, 60);

        y = 112;

        // English guide sections so PDF characters render cleanly
        const pdfSections = [
            {
                title: "1. Starting Your Business",
                summary: "Step-by-step foundation to launch a sustainable business with low initial capital.",
                points: [
                    "Validate Market Demand: Choose a product or service that solves a real need for local or online buyers.",
                    "Start Lean (Small Batch): Avoid heavy upfront inventory; launch with a small batch and test customer feedback.",
                    "Build Brand Identity: Pick a memorable store name, clear product photos, and set up your BloomPath Online Storefront.",
                    "Separate Personal & Business Money: Keep a dedicated bank account or ledger from Day 1.",
                ],
            },
            {
                title: "2. Making Consistent Profit",
                summary: "How to price products accurately so every hidden cost is covered and margins stay healthy.",
                points: [
                    "Calculate True Unit Cost: Include raw materials, packaging, your own labor time, and utilities/overhead.",
                    "Use the Smart Pricing Calculator: Apply a healthy 25%-40% profit margin before setting your selling price.",
                    "Keep Delivery Fees Separate: Never absorb courier costs out of product profit; set a clear Store Delivery Fee.",
                    "Create Value Bundles: Offer 2-in-1 or 3-in-1 gift sets to increase average order value.",
                ],
            },
            {
                title: "3. Sustaining & Staying Consistent",
                summary: "Habits and systems that build customer trust and keep cash flow steady month after month.",
                points: [
                    "Maintain Consistent Quality: Deliver the exact same quality on the 100th order as on the 1st order.",
                    "Fast Order Confirmation: Confirm incoming orders promptly in Order Management so buyers receive their receipt.",
                    "Build a Cash Buffer: Reinvest or save 15%-20% of monthly net profit for bulk material purchases and emergencies.",
                    "Collect Repeat Customer Feedback: Follow up after delivery to build loyalty and improve packaging or finish.",
                ],
            },
            {
                title: "4. Scaling & Growing Your Business",
                summary: "Actionable strategies to expand your reach, streamline operations, and grow revenue.",
                points: [
                    "Track Financial Reports: Identify your top-selling, highest-margin items and focus production on winners.",
                    "Share Your Storefront Link: Promote your BloomPath store link on WhatsApp Status, Instagram Reels, and Facebook.",
                    "Launch Seasonal Gift Editions: Introduce curated packs for festive seasons, weddings, and corporate gifting.",
                    "Switch to Wholesale Sourcing: Buy packaging and raw materials in bulk to cut unit costs by 15%-25%.",
                ],
            },
        ];

        pdfSections.forEach((sec) => {
            ensureSpace(44);
            addWrappedText(sec.title, 13, "bold", [27, 67, 50], 18);
            addWrappedText(sec.summary, 10, "italic", [92, 104, 98], 14);
            y += 4;
            sec.points.forEach((pt, idx) => {
                addWrappedText(`${idx + 1}. ${pt}`, 10, "normal", [20, 33, 27], 14.5, 10);
            });
            y += 12;
        });

        ensureSpace(40);
        addWrappedText("Profitable Business Ideas to Start", 13, "bold", [27, 67, 50], 18);
        y += 4;

        businessIdeas.forEach((item, idx) => {
            const cleanIdea = String(item.idea || "").replace(/[^\x20-\x7E]/g, " ");
            const cleanCategory = String(item.category || "").replace(/[^\x20-\x7E]/g, " ");
            const cleanCapital = String(item.capital || "").replace(/[^\x20-\x7E]/g, " ");
            ensureSpace(36);
            addWrappedText(`${idx + 1}. ${cleanCategory} - ${cleanIdea}`, 10, "bold", [20, 33, 27], 14.5, 6);
            addWrappedText(`Capital: ${cleanCapital}  |  Target Margin: ${item.margin}`, 9.5, "normal", [77, 94, 85], 14, 16);
            y += 6;
        });

        doc.save("BloomPath_Business_Growth_Guideline.pdf");
        setDownloadedMsg(
            isSi
                ? "BloomPath_Business_Growth_Guideline.pdf කෙලින්ම download විය!"
                : "Downloaded BloomPath_Business_Growth_Guideline.pdf directly!"
        );
        setTimeout(() => setDownloadedMsg(""), 4000);
    };

    return (
        <section className="section-wrap" id="business-guideline-section">
            <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "18px", borderBottom: "1px solid #e3ebe6", paddingBottom: "14px" }}>
                    <div>
                        <span className="feature-badge">{isSi ? "ව්‍යවසායක මාර්ගෝපදේශය" : "Entrepreneur Playbook"}</span>
                        <h2 style={{ margin: "8px 0 4px", color: "#14211b" }}>
                            {isSi ? "ව්‍යාපාරයක් සාර්ථකව ආරම්භ කර දියුණු කරගන්නා ආකාරය" : "Complete Business Growth & Startup Guideline"}
                        </h2>
                        <p style={{ margin: 0, fontSize: "13.5px", color: "#5c6862" }}>
                            {isSi ? "ආරම්භයේ සිට ලාභ ලැබීම, ස්ථාවරව පවත්වාගෙන යාම සහ ව්‍යාපාරය පුළුල් කිරීම දක්වා සම්පූර්ණ මාර්ගෝපදේශය." : "Step-by-step roadmap covering how to start, price for profit, stay consistent, and scale up."}
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button type="button" className="btn-sm" style={{ width: "auto", padding: "8px 16px" }} onClick={handleDownloadPdf}>
                            ⬇️ {isSi ? "Download PDF" : "Download PDF"}
                        </button>
                    </div>
                </div>

                {downloadedMsg && <p className="status-msg success" style={{ marginBottom: "14px" }}>{downloadedMsg}</p>}

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" }}>
                    {guideSections.map((sec) => (
                        <button key={sec.id} type="button" className={activeTab === sec.id ? "btn-sm" : "btn-outline"} style={{ width: "auto", padding: "8px 14px", fontSize: "13px" }} onClick={() => setActiveTab(sec.id)}>
                            {sec.icon} {sec.title}
                        </button>
                    ))}
                </div>

                <div style={{ padding: "16px", borderRadius: "10px", background: "#f6faf8", border: "1px solid #d5e2db", marginBottom: "20px" }}>
                    <h3 style={{ margin: "0 0 6px", color: "#1b4332" }}>{currentSection.icon} {currentSection.title}</h3>
                    <p style={{ margin: "0 0 12px", fontSize: "13.5px", color: "#4d5e55" }}>{currentSection.summary}</p>
                    <ul style={{ margin: 0, paddingLeft: "20px", color: "#14211b", fontSize: "14px" }}>
                        {currentSection.points.map((pt, idx) => <li key={idx} style={{ marginBottom: "8px", lineHeight: 1.55 }}>{pt}</li>)}
                    </ul>
                </div>

                <div>
                    <h3 style={{ margin: "0 0 12px", color: "#14211b" }}>💡 {isSi ? "ලාභදායී ව්‍යාපාර අදහස් (Business Ideas)" : "Profitable Business Ideas to Start"}</h3>
                    <div className="feature-grid">
                        {businessIdeas.map((item, i) => (
                            <div key={i} className="feature-tile">
                                <span className="feature-badge">{item.category}</span>
                                <h4 style={{ margin: "10px 0 6px", color: "#14211b", fontSize: "14.5px" }}>{item.idea}</h4>
                                <div style={{ fontSize: "12.5px", color: "#5c6862", marginTop: "6px" }}>
                                    <div>💵 {item.capital}</div>
                                    <div style={{ color: "#1b4332", fontWeight: 600, marginTop: "2px" }}>
                                        📈 {isSi ? "ඉලක්කගත ලාභය:" : "Target Margin:"} {item.margin}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

function HeroSlideshowCard({ lang = "en", regEmail, setRegEmail, onStartRegister, onJumpToGuide, onJumpToStores }) {
    const isSi = lang === "si";
    const [activeSlide, setActiveSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const slides = [
        {
            id: "start",
            type: "register",
            badge: isSi ? "BloomPath වේදිකාව" : "BloomPath Hub",
            title: isSi ? "ඔබේ ව්‍යාපාරය BloomPath සමඟ අරඹන්න" : "Your business starts with BloomPath",
            subtitle: isSi ? "භාණ්ඩවල මිල නිවැරදිව ගණනය කරන්න, online store එකක් අරඹන්න, ඇණවුම් හඹා යන්න සහ පැහැදිලි මූල්‍ය වාර්තා ලබාගන්න." : "Price products smartly, launch your online store, track orders, and view clear financial reports built for women-led businesses.",
            image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80",
            imageAlt: "Women-led business workspace",
        },
        {
            id: "ideas",
            type: "cta",
            badge: isSi ? "අදහස් සහ මඟපෙන්වීම" : "Ideas & Guidance",
            title: isSi ? "ව්‍යාපාර අදහස් සහ දියුණු වන රහස් දැනගන්න එන්න" : "Come discover business ideas & how to grow",
            subtitle: isSi ? "පටන් ගන්නා හැටි, ලාභ ලබන ක්‍රම, ව්‍යාපාරය ස්ථාවරව තබාගන්නා හැටි සහ ලාභදායී business ideas අපේ Guideline එකෙන් බලන්න." : "Explore startup steps, profit pricing formulas, consistency habits, and ready-to-start business ideas in our guide.",
            image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
            imageAlt: "Entrepreneurship planning and ideas",
            ctaLabel: isSi ? "Guideline & Ideas බලන්න →" : "Explore Ideas & Guide →",
            onCtaClick: onJumpToGuide,
        },
        {
            id: "stores",
            type: "cta",
            badge: isSi ? "වෙළඳසැල් සහ ඇණවුම්" : "Stores & Orders",
            title: isSi ? "වෙළඳසැල් නරඹන්න, ඇණවුම් කරන්න, Receipt ලබන්න" : "Browse stores, place orders & get receipts",
            subtitle: isSi ? "වෙනත් ව්‍යවසායිකාවන්ගේ stores බලන්න, delivery charge සමඟ පහසුවෙන් order කරන්න, තහවුරු වූ විට receipt එක ලබාගන්න." : "Discover independent stores, see clear delivery fees upfront, and receive confirmation receipts right in your profile.",
            image: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=80",
            imageAlt: "Curated boutique and online storefront",
            ctaLabel: isSi ? "Stores බලන්න →" : "Browse Stores →",
            onCtaClick: onJumpToStores,
        },
    ];

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => setActiveSlide((prev) => (prev + 1) % slides.length), 2000);
        return () => clearInterval(timer);
    }, [isPaused, slides.length]);

    const current = slides[activeSlide] || slides[0];

    return (
        <div
            className="card"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            style={{ borderRadius: "20px", padding: "28px", background: "#ffffff", boxShadow: "0 14px 34px rgba(15, 23, 19, 0.14)", transition: "all 0.25s ease" }}
        >
            <div style={{ width: "100%", height: "155px", borderRadius: "14px", overflow: "hidden", marginBottom: "18px", position: "relative", background: "#eef4f0" }}>
                <img src={current.image} alt={current.imageAlt} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                <span className="feature-badge" style={{ position: "absolute", top: "10px", left: "10px", background: "rgba(255, 255, 255, 0.92)" }}>{current.badge}</span>
            </div>

            <h2 style={{ margin: "0 0 10px", fontSize: "26px", lineHeight: 1.2, color: "#111815" }}>{current.title}</h2>
            <p style={{ margin: "0 0 20px", fontSize: "14.5px", lineHeight: 1.55, color: "#4b5952" }}>{current.subtitle}</p>

            {current.type === "register" ? (
                <form onSubmit={onStartRegister} style={{ background: "#121514", color: "#ffffff", borderRadius: "16px", padding: "18px 20px" }}>
                    <div style={{ fontWeight: 700, fontSize: "17px", marginBottom: "4px" }}>{isSi ? "ලියාපදිංචි වන්න (Register)" : "Register"}</div>
                    <div style={{ fontSize: "13px", color: "#b7c2bc", marginBottom: "14px" }}>
                        {isSi ? "Email තහවුරු කිරීම සමඟ ඔබේ ගිණුම සාදන්න." : "Create your account with email verification."}
                    </div>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <input
                            type="email"
                            placeholder={isSi ? "ඔබේ email ලිපිනය ඇතුළත් කරන්න" : "Enter your email"}
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            style={{ flex: 1, margin: 0, background: "#232826", color: "#ffffff", border: "1px solid #353d39", borderRadius: "10px", padding: "12px 14px" }}
                        />
                        <button type="submit" style={{ width: "46px", height: "46px", borderRadius: "10px", border: "none", background: "#499268", color: "#ffffff", fontSize: "18px", fontWeight: 700, cursor: "pointer", flexShrink: 0 }} aria-label="Continue to Register">→</button>
                    </div>
                </form>
            ) : (
                <div style={{ background: "#121514", color: "#ffffff", borderRadius: "16px", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: "15.5px" }}>{isSi ? "අදම පියවරක් ඉදිරියට තබන්න" : "Take the next step today"}</div>
                        <div style={{ fontSize: "12.5px", color: "#b7c2bc", marginTop: "2px" }}>
                            {isSi ? "නොමිලේ විස්තර සහ අදහස් බලන්න." : "Free ideas, tips & guides for women entrepreneurs."}
                        </div>
                    </div>
                    <button type="button" onClick={current.onCtaClick} style={{ width: "auto", padding: "10px 16px", borderRadius: "10px", border: "none", background: "#499268", color: "#ffffff", fontWeight: 600, fontSize: "13.5px", cursor: "pointer" }}>
                        {current.ctaLabel}
                    </button>
                </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", fontSize: "12px", color: "#6c7872" }}>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    {slides.map((s, idx) => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={() => setActiveSlide(idx)}
                            aria-label={`Slide ${idx + 1}`}
                            style={{ width: idx === activeSlide ? "22px" : "8px", height: "8px", padding: 0, borderRadius: "999px", border: "none", background: idx === activeSlide ? "#1b4332" : "#cbd8d1", cursor: "pointer", transition: "all 0.2s ease" }}
                        />
                    ))}
                </div>
                <span>{isPaused ? "Paused" : isSi ? "2s Live" : "Auto • 2s"}</span>
            </div>
        </div>
    );
}

function CustomerProfileIcon({ user, onClick }) {
    const email = safeGetEmail(user);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        const updateBadge = () => {
            if (!email) { setUnreadCount(0); return; }
            const count = safeReadArray("bloompathCustomerNotifications").filter((n) => safeGetEmail({ email: n.customerEmail }) === email && !n.read).length;
            setUnreadCount(count);
        };
        updateBadge();
        window.addEventListener("storage", updateBadge);
        window.addEventListener("bloompath-notifications-updated", updateBadge);
        return () => {
            window.removeEventListener("storage", updateBadge);
            window.removeEventListener("bloompath-notifications-updated", updateBadge);
        };
    }, [email]);

    const initials = (user?.name || "C").toString().trim().split(/\s+/).map((part) => part[0] || "").join("").slice(0, 2).toUpperCase() || "C";

    return (
        <button
            type="button"
            onClick={onClick}
            title="Open Customer Profile"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "5px 12px 5px 6px", borderRadius: "999px", border: "1px solid #c9dcd1", background: "#f4f9f6", color: "#14211b", cursor: "pointer", fontSize: "13px", fontWeight: 600, width: "auto" }}
        >
            <span style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#1b4332", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700 }}>{initials}</span>
            <span>{user?.name || "Profile"}</span>
            {unreadCount > 0 && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 7px", borderRadius: "999px", background: "#d95d1e", color: "#ffffff", fontSize: "11px", fontWeight: 700 }}>
                    🔔 {unreadCount}
                </span>
            )}
        </button>
    );
}

function CustomerProfileView({ user, setUser, onBack }) {
    const email = safeGetEmail(user);
    const phoneKey = `bloompathCustomerPhone_${email}`;
    const addressKey = `bloompathCustomerAddress_${email}`;

    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [isEditing, setIsEditing] = useState(false);
    const [profileName, setProfileName] = useState(user?.name || "");
    const [profilePhone, setProfilePhone] = useState(() => localStorage.getItem(phoneKey) || user?.phone || "");
    const [profileAddress, setProfileAddress] = useState(() => localStorage.getItem(addressKey) || user?.address || "");
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileMsg, setProfileMsg] = useState({ text: "", type: "" });

    const [feedbackDrafts, setFeedbackDrafts] = useState({});
    const [submittingFeedbackKey, setSubmittingFeedbackKey] = useState(null);

    useEffect(() => {
        setProfileName(user?.name || "");
        setProfilePhone(localStorage.getItem(phoneKey) || user?.phone || "");
        setProfileAddress(localStorage.getItem(addressKey) || user?.address || "");
    }, [user, phoneKey, addressKey]);

    useEffect(() => {
        const syncNotifications = () => {
            if (!email) { setNotifications([]); return; }
            setNotifications(safeReadArray("bloompathCustomerNotifications").filter((n) => safeGetEmail({ email: n.customerEmail }) === email));
        };
        syncNotifications();
        window.addEventListener("bloompath-notifications-updated", syncNotifications);
        return () => window.removeEventListener("bloompath-notifications-updated", syncNotifications);
    }, [email]);

    useEffect(() => {
        if (!email) { setOrders([]); return; }
        setLoadingOrders(true);
        setOrders(safeReadArray("bloompathPlacedOrders").filter((o) => safeGetEmail({ email: o.customerEmail }) === email));
        setLoadingOrders(false);
    }, [email]);

    const handleMarkAllRead = () => {
        if (!email) return;
        const all = safeReadArray("bloompathCustomerNotifications").map((n) => safeGetEmail({ email: n.customerEmail }) === email ? { ...n, read: true } : n);
        localStorage.setItem("bloompathCustomerNotifications", JSON.stringify(all));
        window.dispatchEvent(new Event("bloompath-notifications-updated"));
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileMsg({ text: "", type: "" });
        if (profileName.trim().length < 2) {
            setProfileMsg({ text: "Name must be at least 2 characters.", type: "error" });
            return;
        }
        if (profilePhone.trim() && !isValid10DigitPhone(profilePhone.trim())) {
            setProfileMsg({ text: "Invalid phone number — please enter a valid 10-digit phone / WhatsApp number.", type: "error" });
            return;
        }
        const cleanPhone = profilePhone.trim().replace(/\D/g, "");
        setSavingProfile(true);
        try {
            localStorage.setItem(phoneKey, cleanPhone);
            localStorage.setItem(addressKey, profileAddress.trim());
            const updatedUser = { ...user, name: profileName.trim(), phone: cleanPhone, address: profileAddress.trim() };

            if (user?.id) {
                try {
                    const res = await fetch(`${API_URL}/${user.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(updatedUser),
                    });
                    if (res.ok) {
                        const serverData = await res.json();
                        const merged = { ...updatedUser, ...serverData, name: serverData?.name || updatedUser.name };
                        setUser(merged);
                        localStorage.setItem("bloompathUser", JSON.stringify(merged));
                        setIsEditing(false);
                        setProfileMsg({ text: "Profile updated successfully.", type: "success" });
                        return;
                    }
                } catch {}
            }
            setUser(updatedUser);
            localStorage.setItem("bloompathUser", JSON.stringify(updatedUser));
            setIsEditing(false);
            setProfileMsg({ text: "Profile details saved.", type: "success" });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleFeedbackDraftChange = (key, field, value) => {
        setFeedbackDrafts((prev) => ({
            ...prev,
            [key]: {
                rating: prev[key]?.rating ?? 5,
                customerFeedback: prev[key]?.customerFeedback ?? "",
                [field]: value,
            },
        }));
    };

    const handleSubmitDeliveredFeedback = async (notif, rowKey) => {
        const orderId = notif?.orderId;
        const draft = feedbackDrafts[rowKey] || { rating: 5, customerFeedback: "" };
        const feedbackText = String(draft.customerFeedback || "").trim();
        const ratingVal = Math.max(1, Math.min(5, Number(draft.rating) || 5));

        if (!feedbackText) {
            setProfileMsg({ text: "Please enter your feedback before submitting.", type: "error" });
            return;
        }

        setSubmittingFeedbackKey(rowKey);
        setProfileMsg({ text: "", type: "" });

        try {
            let updatedData = { rating: ratingVal, customerFeedback: feedbackText };
            if (orderId != null && !String(orderId).startsWith("ORD-")) {
                const res = await fetch(`${ORDERS_API}/${orderId}/feedback`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ rating: ratingVal, customerFeedback: feedbackText }),
                });
                if (res.ok) {
                    const serverJson = await res.json();
                    updatedData = {
                        ...updatedData,
                        ...serverJson,
                        rating: serverJson?.rating ?? ratingVal,
                        customerFeedback: serverJson?.customerFeedback ?? feedbackText,
                    };
                }
            }

            const allNotifs = safeReadArray("bloompathCustomerNotifications").map((item) => {
                const sameNotif =
                    (notif.id && item.id === notif.id) ||
                    (orderId != null && String(item.orderId) === String(orderId) && String(item.status || "").toUpperCase() === "DELIVERED");
                return sameNotif
                    ? {
                        ...item,
                        rating: updatedData.rating,
                        customerFeedback: updatedData.customerFeedback,
                        ownerReply: updatedData.ownerReply ?? item.ownerReply ?? "",
                    }
                    : item;
            });
            localStorage.setItem("bloompathCustomerNotifications", JSON.stringify(allNotifs));
            window.dispatchEvent(new Event("bloompath-notifications-updated"));
            setProfileMsg({ text: "Thank you! Your feedback has been submitted.", type: "success" });
        } catch {
            setProfileMsg({ text: "Could not submit feedback right now.", type: "error" });
        } finally {
            setSubmittingFeedbackKey(null);
        }
    };

    const unreadCount = notifications.filter((n) => !n.read).length;

    return (
        <section className="section-wrap">
            <button type="button" className="btn-outline" style={{ marginBottom: "16px" }} onClick={onBack}>← Back to Stores</button>

            <div className="card" style={{ marginBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
                    <div>
                        <h2 style={{ margin: 0, color: "#14211b" }}>Customer Profile</h2>
                        <p style={{ fontSize: "13px", color: "#5c6862", margin: "4px 0 0" }}>Manage your personal details, order updates, and placed orders.</p>
                    </div>
                    <button type="button" className={isEditing ? "btn-outline" : "btn-sm"} style={{ width: "auto" }} onClick={() => { setIsEditing((prev) => !prev); setProfileMsg({ text: "", type: "" }); }}>
                        {isEditing ? "✕ Cancel Edit" : "✎ Edit Profile"}
                    </button>
                </div>

                {!isEditing ? (
                    <div>
                        <div className="breakdown-row"><span>Full Name</span><strong>{user?.name || "Customer"}</strong></div>
                        <div className="breakdown-row"><span>Email Address</span><strong>{email || "—"}</strong></div>
                        <div className="breakdown-row"><span>Phone / WhatsApp</span><strong>{profilePhone || "Not set"}</strong></div>
                        <div className="breakdown-row" style={{ borderBottom: "none" }}><span>Delivery Address</span><strong>{profileAddress || "Not set"}</strong></div>
                    </div>
                ) : (
                    <form onSubmit={handleSaveProfile} noValidate>
                        <div className="input-row">
                            <div>
                                <label className="form-label">Full Name</label>
                                <input type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                            </div>
                            <div>
                                <label className="form-label">Phone / WhatsApp (10 digits)</label>
                                <input type="text" inputMode="numeric" placeholder="e.g., 0712345678" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
                            </div>
                        </div>
                        <label className="form-label">Delivery Address</label>
                        <input type="text" placeholder="e.g., Homagama, Colombo" value={profileAddress} onChange={(e) => setProfileAddress(e.target.value)} />
                        <button type="submit" disabled={savingProfile} style={{ width: "auto" }}>{savingProfile ? "Saving Profile..." : "Save Profile"}</button>
                    </form>
                )}

                {profileMsg.text && <p className={`status-msg ${profileMsg.type}`}>{profileMsg.text}</p>}
            </div>

            <div className="card" style={{ marginBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
                    <h3 style={{ margin: 0, color: "#14211b" }}>Order Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ""}</h3>
                    {unreadCount > 0 && (
                        <button type="button" className="btn-outline" style={{ width: "auto", padding: "5px 12px", fontSize: "12.5px" }} onClick={handleMarkAllRead}>
                            Mark all as read
                        </button>
                    )}
                </div>

                {notifications.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872", margin: 0 }}>No order updates yet. You will be notified when a store owner updates your order status.</p>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {notifications.map((notif, index) => {
                            const st = String(notif.status || "UPDATED").toUpperCase();
                            const isDeliveredNotif = st === "DELIVERED" || String(notif.message || "").toUpperCase().includes("DELIVERED");
                            const rowKey = notif.id || `notif_${index}`;
                            const rcp = notif.receipt;
                            return (
                                <div key={rowKey} style={{ padding: "12px 14px", borderRadius: "10px", border: notif.read ? "1px solid #e3ebe6" : "1px solid #95d5b2", background: notif.read ? "#fafcfb" : "#edf7f1" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                                        <div>
                                            <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#14211b" }}>{notif.message || "Order status updated"}</div>
                                            <div style={{ fontSize: "12px", color: "#5c6862", marginTop: "2px" }}>
                                                {notif.storeName ? `${notif.storeName} • ` : ""}{notif.createdAt ? String(notif.createdAt) : "Recent"}
                                            </div>
                                        </div>
                                        <span className={`pill ${st === "DELIVERED" || st === "CONFIRMED" ? "answered" : "pending"}`}>{st}</span>
                                    </div>

                                    {isDeliveredNotif && (
                                        <div style={{ marginTop: "12px", padding: "12px", borderRadius: "8px", background: "#ffffff", border: "1px solid #d5e2db", fontSize: "13px" }}>
                                            {!notif.customerFeedback ? (
                                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                                        <strong style={{ color: "#14211b" }}>Rate this delivered order:</strong>
                                                        <select
                                                            value={feedbackDrafts[rowKey]?.rating ?? 5}
                                                            onChange={(e) => handleFeedbackDraftChange(rowKey, "rating", Number(e.target.value))}
                                                            style={{ width: "auto", marginBottom: 0, padding: "5px 10px" }}
                                                        >
                                                            <option value={5}>★★★★★ (5)</option>
                                                            <option value={4}>★★★★☆ (4)</option>
                                                            <option value={3}>★★★☆☆ (3)</option>
                                                            <option value={2}>★★☆☆☆ (2)</option>
                                                            <option value={1}>★☆☆☆☆ (1)</option>
                                                        </select>
                                                    </div>
                                                    <input
                                                        type="text"
                                                        placeholder="Share your feedback about this order..."
                                                        value={feedbackDrafts[rowKey]?.customerFeedback ?? ""}
                                                        onChange={(e) => handleFeedbackDraftChange(rowKey, "customerFeedback", e.target.value)}
                                                        style={{ marginBottom: 0 }}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn-sm"
                                                        disabled={submittingFeedbackKey === rowKey}
                                                        style={{ width: "auto", padding: "7px 14px" }}
                                                        onClick={() => handleSubmitDeliveredFeedback(notif, rowKey)}
                                                    >
                                                        {submittingFeedbackKey === rowKey ? "Submitting..." : "Submit Feedback"}
                                                    </button>
                                                </div>
                                            ) : (
                                                <div>
                                                    <div style={{ fontWeight: 700, color: "#1b4332" }}>
                                                        Your Rating: {notif.rating || 5} / 5
                                                    </div>
                                                    <div style={{ color: "#14211b", marginTop: "4px" }}>
                                                        <strong>Your Feedback:</strong> {notif.customerFeedback}
                                                    </div>
                                                    {notif.ownerReply && (
                                                        <div style={{ marginTop: "8px", padding: "8px 10px", borderRadius: "6px", background: "#f2f8f4", borderLeft: "3px solid #1b4332", color: "#1b4332" }}>
                                                            <strong>Business Owner Reply:</strong> {notif.ownerReply}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {rcp && (
                                        <div style={{ marginTop: "12px", padding: "14px", borderRadius: "8px", background: "#ffffff", border: "1px dashed #95d5b2", fontSize: "13px" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e3ebe6", paddingBottom: "8px", marginBottom: "8px" }}>
                                                <strong style={{ color: "#1b4332" }}>🧾 ORDER RECEIPT ({rcp.receiptNo})</strong>
                                                <span style={{ fontSize: "12px", color: "#5c6862" }}>{rcp.date}</span>
                                            </div>
                                            <div style={{ marginBottom: "8px", color: "#3b5246" }}>
                                                <div><strong>Store:</strong> {rcp.storeName}{rcp.storePhone ? ` (${rcp.storePhone})` : ""}</div>
                                                <div><strong>Customer:</strong> {rcp.customerName} • {rcp.customerPhone}</div>
                                                <div><strong>Delivery Address:</strong> {rcp.customerAddress}</div>
                                            </div>
                                            <div className="breakdown-row">
                                                <span>{rcp.productName} ({rcp.quantity} × LKR {Number(rcp.unitPrice).toFixed(2)})</span>
                                                <strong>LKR {Number(rcp.subtotal).toFixed(2)}</strong>
                                            </div>
                                            <div className="breakdown-row">
                                                <span>Delivery Charge</span>
                                                <strong>{Number(rcp.deliveryFee) > 0 ? `LKR ${Number(rcp.deliveryFee).toFixed(2)}` : "Free / Pickup"}</strong>
                                            </div>
                                            <div className="breakdown-row" style={{ borderBottom: "none", paddingTop: "8px" }}>
                                                <strong style={{ color: "#14211b" }}>Total Payable</strong>
                                                <strong style={{ color: "#1b4332", fontSize: "15px" }}>LKR {Number(rcp.grandTotal).toFixed(2)}</strong>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="card">
                <h3 style={{ marginTop: 0, marginBottom: "12px", color: "#14211b" }}>Placed Orders ({orders.length})</h3>
                {loadingOrders && orders.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872" }}>Loading your orders...</p>
                ) : orders.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872" }}>You have not placed any orders yet. Select a product in any store to place an order.</p>
                ) : (
                    <table className="saved-table">
                        <thead>
                        <tr><th>Product & Qty</th><th>Store</th><th>Total (LKR)</th><th>Delivery Address</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                        {orders.map((ord, index) => {
                            const totalAmt = Number(ord.totalAmount ?? ord.totalPrice ?? (Number(ord.unitPrice) || 0) * (Number(ord.quantity) || 1) + (Number(ord.deliveryFee) || 0)) || 0;
                            const st = String(ord.status || "PENDING").toUpperCase();
                            return (
                                <tr key={ord.id || `ord_${index}`}>
                                    <td>
                                        <strong>{ord.productName || "Product"}</strong> × {ord.quantity || 1}
                                        {Number(ord.deliveryFee) > 0 && <div style={{ fontSize: "11.5px", color: "#5c6862" }}>Includes LKR {Number(ord.deliveryFee).toFixed(2)} delivery</div>}
                                    </td>
                                    <td>{ord.storeName || ord.ownerEmail || "Store"}</td>
                                    <td style={{ fontWeight: 700, color: "#14211b" }}>LKR {totalAmt.toFixed(2)}</td>
                                    <td>{ord.customerAddress || "—"}</td>
                                    <td><span className={`pill ${st === "DELIVERED" || st === "CONFIRMED" ? "answered" : "pending"}`}>{st}</span></td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}

function OwnerAskAdminBox({ user, questions, setQuestions, t }) {
    const [ownerQuestion, setOwnerQuestion] = useState("");
    const [sentNotice, setSentNotice] = useState("");
    const myQuestions = questions.filter((q) => safeGetEmail({ email: q.askerEmail }) === safeGetEmail(user));

    const handleOwnerAskSubmit = (e) => {
        e.preventDefault();
        if (!ownerQuestion.trim()) return;
        const entry = {
            id: Date.now(),
            askerName: `${user?.name || "Business Owner"} (Owner)`,
            askerEmail: safeGetEmail(user),
            question: ownerQuestion.trim(),
            answer: t.pendingReply,
            status: "Pending",
        };
        const updated = [entry, ...questions];
        setQuestions(updated);
        localStorage.setItem("bloompathQuestions", JSON.stringify(updated));
        setOwnerQuestion("");
        setSentNotice(t.ownerAskSent);
    };

    return (
        <div className="card" style={{ marginTop: "24px" }}>
            <h3 style={{ color: "#14211b", marginTop: 0, marginBottom: "6px" }}>{t.ownerAskAdminTitle}</h3>
            <p style={{ fontSize: "13px", color: "#5c6862", marginBottom: "12px" }}>{t.ownerAskAdminSub}</p>
            <form onSubmit={handleOwnerAskSubmit}>
                <textarea placeholder={t.ownerAskPlaceholder} value={ownerQuestion} onChange={(e) => setOwnerQuestion(e.target.value)} required />
                <button type="submit" className="btn-sm">{t.ownerAskBtn}</button>
            </form>
            {sentNotice && <p className="status-msg success" style={{ textAlign: "left" }}>{sentNotice}</p>}
            {myQuestions.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                    {myQuestions.map((item) => (
                        <div key={item.id} style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #e3ebe6", marginBottom: "8px", background: "#fafcfb" }}>
                            <div style={{ fontWeight: 600, fontSize: "13.5px", color: "#14211b" }}>{item.question}</div>
                            <div style={{ fontSize: "12.5px", color: "#49554f", marginTop: "4px" }}>
                                <strong>{t.adminReplyLabel}:</strong> {item.answer}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function ProductEditModal({ item, onClose, onSaved, onFeedback }) {
    const [editName, setEditName] = useState("");
    const [editPrice, setEditPrice] = useState("");
    const [editImage, setEditImage] = useState("");
    const [editInStock, setEditInStock] = useState(true);
    const [savingEdit, setSavingEdit] = useState(false);

    useEffect(() => {
        if (item) {
            setEditName(item.productName || item.name || "");
            setEditPrice(item.sellingPrice != null ? String(item.sellingPrice) : "");
            setEditImage(item.imageUrl || "");
            setEditInStock(isProductInStock(item));
        }
    }, [item]);

    if (!item) return null;

    const handleEditImageFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) { onFeedback?.({ text: "Please select a valid image file (PNG, JPG, WebP).", type: "error" }); return; }
        if (file.size > 1.5 * 1024 * 1024) { onFeedback?.({ text: "Product image must be under 1.5 MB.", type: "error" }); return; }
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === "string") setEditImage(reader.result); };
        reader.readAsDataURL(file);
    };

    const handleUpdateProduct = async (e) => {
        e.preventDefault();
        if (editName.trim().length < 2) { onFeedback?.({ text: "Product name must be at least 2 characters.", type: "error" }); return; }
        const priceNum = parseFloat(editPrice);
        if (Number.isNaN(priceNum) || priceNum <= 0) { onFeedback?.({ text: "Please enter a valid selling price greater than 0.", type: "error" }); return; }

        setSavingEdit(true);
        try {
            const payload = {
                ...item,
                productName: editName.trim(),
                sellingPrice: Number(priceNum.toFixed(2)),
                imageUrl: editImage.trim(),
                inStock: editInStock,
                available: editInStock,
                stockStatus: editInStock ? "IN_STOCK" : "OUT_OF_STOCK",
            };
            const res = await fetch(`${PRICING_API}/${item.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok) {
                if (item?.id != null) writeStockMap({ ...readStockMap(), [String(item.id)]: editInStock });
                const mergedItem = { ...item, ...data, inStock: editInStock, available: editInStock, stockStatus: editInStock ? "IN_STOCK" : "OUT_OF_STOCK" };
                onSaved(mergedItem);
                onFeedback?.({ text: `"${mergedItem.productName}" updated (${editInStock ? "In Stock" : "Out of Stock"}).`, type: "success" });
                onClose();
            } else {
                onFeedback?.({ text: data.message || "Could not update product.", type: "error" });
            }
        } catch {
            onFeedback?.({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setSavingEdit(false);
        }
    };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15, 28, 22, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 999 }} onClick={onClose}>
            <div className="card" style={{ width: "100%", maxWidth: "480px", margin: 0 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <h3 style={{ margin: 0, color: "#14211b" }}>Edit Product</h3>
                    <button type="button" className="delete-mini-btn" onClick={onClose}>✕</button>
                </div>

                <form onSubmit={handleUpdateProduct} noValidate>
                    <label className="form-label">Product Name</label>
                    <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} />

                    <label className="form-label">Selling Price (LKR)</label>
                    <input type="number" step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />

                    <label className="form-label">Stock / Availability Status</label>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: "8px", border: "1px solid #d5e2db", background: "#f8fbf9", marginBottom: "14px" }}>
                        <span style={{ fontSize: "13.5px", fontWeight: 600, color: "#14211b" }}>
                            {editInStock ? "✓ Available for Customer Orders" : "✕ Out of Stock (Ordering Paused)"}
                        </span>
                        <button type="button" className={editInStock ? "btn-sm" : "btn-outline"} style={{ width: "auto", padding: "5px 12px", fontSize: "12px" }} onClick={() => setEditInStock((prev) => !prev)}>
                            {editInStock ? "In Stock" : "Out of Stock"}
                        </button>
                    </div>

                    <label className="form-label">Product Image</label>
                    {editImage && (
                        <div style={{ marginBottom: "10px" }}>
                            <img src={editImage} alt={editName || "Preview"} style={{ width: "76px", height: "76px", objectFit: "cover", borderRadius: "8px", border: "1px solid #d5e2db" }} />
                        </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
                        <input type="file" accept="image/*" onChange={handleEditImageFile} style={{ padding: "6px" }} />
                        <input type="url" placeholder="Or paste an image URL (https://...)" value={editImage.startsWith("data:") ? "" : editImage} onChange={(e) => setEditImage(e.target.value)} style={{ marginBottom: 0 }} />
                        {editImage && (
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                                <span style={{ fontSize: "12px", color: "#1b4332" }}>✓ Current image attached</span>
                                <button type="button" className="delete-mini-btn" onClick={() => setEditImage("")}>Remove Image</button>
                            </div>
                        )}
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                        <button type="submit" disabled={savingEdit}>{savingEdit ? "Saving..." : "Save Changes"}</button>
                        <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function SmartPricingCalculator({ user, savedItems, setSavedItems, onGoToStore }) {
    const ownerEmail = safeGetEmail(user);
    const [productName, setProductName] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [addImmediatelyToStore, setAddImmediatelyToStore] = useState(false);
    const [materialCost, setMaterialCost] = useState("");
    const [packagingCost, setPackagingCost] = useState("");
    const [laborCost, setLaborCost] = useState("");
    const [overheadCost, setOverheadCost] = useState("");
    const [profitMargin, setProfitMargin] = useState(30);
    const [monthlyUnits, setMonthlyUnits] = useState(50);
    const [saving, setSaving] = useState(false);
    const [togglingId, setTogglingId] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [feedback, setFeedback] = useState({ text: "", type: "" });

    const matVal = parseFloat(materialCost) || 0;
    const packVal = parseFloat(packagingCost) || 0;
    const labVal = parseFloat(laborCost) || 0;
    const ovhVal = parseFloat(overheadCost) || 0;

    const totalCost = matVal + packVal + labVal + ovhVal;
    const marginDecimal = Math.min(Math.max(Number(profitMargin) || 0, 0), 90) / 100;
    const sellingPrice = totalCost > 0 ? Math.round((totalCost / (1 - marginDecimal)) * 100) / 100 : 0;
    const netProfitPerUnit = Math.round((sellingPrice - totalCost) * 100) / 100;
    const estMonthlyRevenue = Math.round(sellingPrice * (Number(monthlyUnits) || 0) * 100) / 100;
    const estMonthlyProfit = Math.round(netProfitPerUnit * (Number(monthlyUnits) || 0) * 100) / 100;
    const monthlyOverheadPool = ovhVal * (Number(monthlyUnits) || 0);
    const breakEvenUnits = netProfitPerUnit > 0 && monthlyOverheadPool > 0 ? Math.ceil(monthlyOverheadPool / netProfitPerUnit) : totalCost > 0 && netProfitPerUnit > 0 ? 1 : 0;

    useEffect(() => {
        if (!ownerEmail) return;
        fetch(`${PRICING_API}/${encodeURIComponent(ownerEmail)}`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => { if (Array.isArray(data)) setSavedItems(data); })
            .catch(() => {});
    }, [ownerEmail, setSavedItems]);

    const validatePricingForm = () => {
        if (!ownerEmail) return "Owner email not found. Please log out and log in again.";
        const name = productName.trim();
        if (!name) return "Please enter a product or service name.";
        if (name.length < 2) return "Product name must be at least 2 characters.";
        for (const c of [{ label: "Raw Materials", val: matVal }, { label: "Packaging & Labels", val: packVal }, { label: "Labor / Time", val: labVal }, { label: "Overhead / Utilities", val: ovhVal }]) {
            if (Number.isNaN(c.val) || c.val < 0) return `${c.label} cost cannot be negative.`;
        }
        if (totalCost <= 0) return "Total production cost must be greater than LKR 0.00.";
        const marginNum = Number(profitMargin);
        if (Number.isNaN(marginNum) || marginNum < 0 || marginNum > 90) return "Profit margin must be between 0% and 90%.";
        const unitsNum = Number(monthlyUnits);
        if (!Number.isInteger(unitsNum) || unitsNum < 1) return "Estimated monthly sales must be at least 1 unit.";
        return "";
    };

    const handleProductImageFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setFeedback({ text: "", type: "" });
        if (!file.type.startsWith("image/")) { setFeedback({ text: "Please select a valid image file (PNG, JPG, WebP).", type: "error" }); return; }
        if (file.size > 1.5 * 1024 * 1024) { setFeedback({ text: "Product image must be under 1.5 MB.", type: "error" }); return; }
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === "string") setImageUrl(reader.result); };
        reader.readAsDataURL(file);
    };

    const handleSavePricing = async (e) => {
        e.preventDefault();
        setFeedback({ text: "", type: "" });
        const validationError = validatePricingForm();
        if (validationError) { setFeedback({ text: validationError, type: "error" }); return; }

        setSaving(true);
        try {
            const payload = {
                ownerEmail,
                productName: productName.trim(),
                imageUrl: imageUrl.trim(),
                inStore: Boolean(addImmediatelyToStore),
                inStock: true,
                available: true,
                stockStatus: "IN_STOCK",
                materialCost: matVal,
                packagingCost: packVal,
                laborCost: labVal,
                overheadCost: ovhVal,
                totalCost: Number(totalCost.toFixed(2)),
                profitMargin: Number(profitMargin),
                sellingPrice: Number(sellingPrice.toFixed(2)),
                profitPerUnit: Number(netProfitPerUnit.toFixed(2)),
                estimatedMonthlyUnits: parseInt(monthlyUnits || "0", 10),
            };
            const res = await fetch(PRICING_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok) {
                if (data?.id != null) writeStockMap({ ...readStockMap(), [String(data.id)]: true });
                setSavedItems((prev) => [{ ...data, inStock: true }, ...prev]);
                setProductName(""); setImageUrl(""); setMaterialCost(""); setPackagingCost(""); setLaborCost(""); setOverheadCost("");
                setFeedback({ text: addImmediatelyToStore ? "Saved to MySQL and added to your store catalog!" : "Saved to MySQL database!", type: "success" });
            } else {
                setFeedback({ text: data.message || "Failed to save pricing.", type: "error" });
            }
        } catch {
            setFeedback({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStore = async (item) => {
        setFeedback({ text: "", type: "" });
        setTogglingId(item.id);
        const nextInStore = !Boolean(item.inStore);
        try {
            const res = await fetch(`${PRICING_API}/${item.id}/store`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ inStore: nextInStore, imageUrl: item.imageUrl || "" }),
            });
            const updated = await res.json();
            if (res.ok) {
                setSavedItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, ...updated } : row)));
                setFeedback({ text: nextInStore ? `"${item.productName}" added to your store.` : `"${item.productName}" removed from your store.`, type: "success" });
            } else {
                setFeedback({ text: updated.message || "Could not update store status.", type: "error" });
            }
        } catch {
            setFeedback({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setTogglingId(null);
        }
    };

    const handleDelete = async (id) => {
        setFeedback({ text: "", type: "" });
        try {
            const res = await fetch(`${PRICING_API}/${id}`, { method: "DELETE" });
            if (res.ok) {
                const nextMap = { ...readStockMap() };
                delete nextMap[String(id)];
                writeStockMap(nextMap);
                setSavedItems((prev) => prev.filter((item) => item.id !== id));
                setFeedback({ text: "Removed from catalog.", type: "success" });
            }
        } catch {
            setFeedback({ text: "Failed to remove item.", type: "error" });
        }
    };

    const inStoreCount = savedItems.filter((i) => i.inStore).length;

    return (
        <div>
            <ProductEditModal item={editingItem} onClose={() => setEditingItem(null)} onSaved={(updated) => setSavedItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))} onFeedback={setFeedback} />

            <div className="two-col-grid">
                <div className="card">
                    <h3 style={{ color: "#14211b", marginBottom: "14px" }}>Calculate Product / Service Price</h3>
                    <form onSubmit={handleSavePricing} noValidate>
                        <label className="form-label">Product or Service Name</label>
                        <input type="text" placeholder="e.g., Chocolate Cupcake" value={productName} onChange={(e) => setProductName(e.target.value)} />

                        <label className="form-label">Product Image (Optional)</label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                            <input type="file" accept="image/*" onChange={handleProductImageFile} style={{ padding: "6px" }} />
                            <input type="url" placeholder="Or paste an image URL (https://...)" value={imageUrl.startsWith("data:") ? "" : imageUrl} onChange={(e) => setImageUrl(e.target.value)} style={{ marginBottom: 0 }} />
                            {imageUrl && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                                    <span style={{ fontSize: "12px", color: "#1b4332" }}>✓ Product image attached</span>
                                    <button type="button" className="delete-mini-btn" onClick={() => setImageUrl("")}>Clear Image</button>
                                </div>
                            )}
                        </div>

                        <div className="input-row">
                            <div>
                                <label className="form-label">Raw Materials (LKR)</label>
                                <input type="number" step="0.01" placeholder="0.00" value={materialCost} onChange={(e) => setMaterialCost(e.target.value)} />
                            </div>
                            <div>
                                <label className="form-label">Packaging & Labels (LKR)</label>
                                <input type="number" step="0.01" placeholder="0.00" value={packagingCost} onChange={(e) => setPackagingCost(e.target.value)} />
                            </div>
                        </div>

                        <div className="input-row">
                            <div>
                                <label className="form-label">Your Labor / Time (LKR)</label>
                                <input type="number" step="0.01" placeholder="0.00" value={laborCost} onChange={(e) => setLaborCost(e.target.value)} />
                            </div>
                            <div>
                                <label className="form-label">Overhead / Utilities (LKR)</label>
                                <input type="number" step="0.01" placeholder="0.00" value={overheadCost} onChange={(e) => setOverheadCost(e.target.value)} />
                            </div>
                        </div>

                        <div className="input-row">
                            <div>
                                <label className="form-label">Target Profit Margin: <strong>{profitMargin}%</strong></label>
                                <input type="range" min="5" max="80" value={profitMargin} onChange={(e) => setProfitMargin(Number(e.target.value))} />
                            </div>
                            <div>
                                <label className="form-label">Est. Monthly Sales (Units)</label>
                                <input type="number" step="1" value={monthlyUnits} onChange={(e) => setMonthlyUnits(e.target.value)} />
                            </div>
                        </div>

                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", marginBottom: "14px", cursor: "pointer" }}>
                            <input type="checkbox" checked={addImmediatelyToStore} onChange={(e) => setAddImmediatelyToStore(e.target.checked)} style={{ width: "auto", margin: 0 }} />
                            Add to my Online Store after saving
                        </label>

                        <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Pricing to My Catalog"}</button>
                    </form>
                    {feedback.text && <p className={`status-msg ${feedback.type}`}>{feedback.text}</p>}
                </div>

                <div className="card">
                    <h3 style={{ color: "#14211b", marginBottom: "14px" }}>Smart Price Breakdown</h3>
                    <div className="result-highlight">
                        <span>Recommended Selling Price</span>
                        <h2>LKR {sellingPrice.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
                    </div>
                    <div className="breakdown-row"><span>Total Production Cost / Unit</span><strong>LKR {totalCost.toFixed(2)}</strong></div>
                    <div className="breakdown-row"><span>Net Profit / Unit ({profitMargin}%)</span><strong style={{ color: "#1b4332" }}>+ LKR {netProfitPerUnit.toFixed(2)}</strong></div>
                    <div className="breakdown-row"><span>Est. Monthly Revenue ({monthlyUnits} units)</span><strong>LKR {estMonthlyRevenue.toFixed(2)}</strong></div>
                    <div className="breakdown-row"><span>Est. Monthly Net Profit</span><strong style={{ color: "#1b4332" }}>LKR {estMonthlyProfit.toFixed(2)}</strong></div>
                    <div className="breakdown-row" style={{ borderBottom: "none" }}>
                        <span>Break-Even Sales Target</span>
                        <strong style={{ color: "#0f5132" }}>{breakEvenUnits > 0 ? `${breakEvenUnits} units / month` : "—"}</strong>
                    </div>

                    {totalCost > 0 && (
                        <div style={{ marginTop: "12px", padding: "10px 12px", borderRadius: "8px", background: profitMargin >= 25 ? "#edf7f1" : "#fff8e7", border: profitMargin >= 25 ? "1px solid #cce3d6" : "1px solid #f5dfa8", fontSize: "12.5px", color: profitMargin >= 25 ? "#1b4332" : "#7c5300" }}>
                            {profitMargin >= 25 ? `✓ Healthy ${profitMargin}% margin — selling ${breakEvenUnits} unit(s) covers your monthly overhead.` : `⚠ Low margin (${profitMargin}%) — consider 25%+ margin to protect your business profit.`}
                        </div>
                    )}
                </div>
            </div>

            <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "6px" }}>
                    <div>
                        <h3 style={{ color: "#14211b", marginBottom: "4px" }}>Saved Product Pricing List ({inStoreCount} in Store)</h3>
                        <p style={{ fontSize: "13px", color: "#5c6862", margin: 0 }}>Stored in MySQL for your account. Click <strong>+ Add to Store</strong> to add items to your store.</p>
                    </div>
                    {onGoToStore && <button type="button" className="btn-sm" onClick={onGoToStore}>Go to Online Store →</button>}
                </div>

                {savedItems.length === 0 ? (
                    <p style={{ marginTop: "14px", fontSize: "14px", color: "#6c7872" }}>No saved pricing items yet. Enter costs above and click Save.</p>
                ) : (
                    <table className="saved-table">
                        <thead>
                        <tr><th>Product Name</th><th>Unit Cost</th><th>Margin</th><th>Selling Price</th><th>Store</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                        {savedItems.map((item) => (
                            <tr key={item.id}>
                                <td>
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                        {item.imageUrl && <img src={item.imageUrl} alt={item.productName || item.name} style={{ width: "38px", height: "38px", objectFit: "cover", borderRadius: "6px" }} />}
                                        <strong>{item.productName || item.name}</strong>
                                    </div>
                                </td>
                                <td>LKR {Number(item.totalCost).toFixed(2)}</td>
                                <td>{item.profitMargin ?? item.margin}%</td>
                                <td style={{ color: "#14211b", fontWeight: 700 }}>LKR {Number(item.sellingPrice).toFixed(2)}</td>
                                <td>
                                    <button type="button" className={item.inStore ? "btn-outline" : "btn-sm"} disabled={togglingId === item.id} onClick={() => handleToggleStore(item)}>
                                        {togglingId === item.id ? "Saving..." : item.inStore ? "✓ In Store" : "+ Add to Store"}
                                    </button>
                                </td>
                                <td>
                                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                        <button type="button" className="btn-outline" style={{ padding: "5px 10px", fontSize: "12px" }} onClick={() => setEditingItem(item)}>Edit</button>
                                        <button type="button" className="delete-mini-btn" onClick={() => handleDelete(item.id)}>Remove</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

function OnlineStoreBuilder({ user, savedPricing, setSavedItems, storeProfile, setStoreProfile }) {
    const ownerEmail = safeGetEmail(user);
    const [storeName, setStoreName] = useState(storeProfile?.storeName || "");
    const [tagline, setTagline] = useState(storeProfile?.tagline || "");
    const [bannerUrl, setBannerUrl] = useState(storeProfile?.bannerUrl || "");
    const [description, setDescription] = useState(storeProfile?.description || "");
    const [category, setCategory] = useState(storeProfile?.category || "Food & Bakery");
    const [phone, setPhone] = useState(storeProfile?.phone || "");
    const [city, setCity] = useState(storeProfile?.city || "");
    const [deliveryFee, setDeliveryFee] = useState(storeProfile?.deliveryFee != null ? String(storeProfile.deliveryFee) : "0");
    const [published, setPublished] = useState(storeProfile?.published !== undefined ? storeProfile.published : true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ text: "", type: "" });

    const [quickName, setQuickName] = useState("");
    const [quickPrice, setQuickPrice] = useState("");
    const [quickImage, setQuickImage] = useState("");
    const [quickInStock, setQuickInStock] = useState(true);
    const [quickSaving, setQuickSaving] = useState(false);
    const [showDirectAddForm, setShowDirectAddForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [togglingStockId, setTogglingStockId] = useState(null);

    const hasExistingStore = Boolean(storeProfile?.storeName);
    const [showStoreForm, setShowStoreForm] = useState(!Boolean(storeProfile?.storeName));

    useEffect(() => {
        if (!ownerEmail) return;
        fetch(`${STORE_API}/${encodeURIComponent(ownerEmail)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data && data.storeName) {
                    setStoreProfile(data);
                    setStoreName(data.storeName || "");
                    setTagline(data.tagline || "");
                    setBannerUrl(data.bannerUrl || "");
                    setDescription(data.description || "");
                    setCategory(data.category || "Food & Bakery");
                    setPhone(data.phone || "");
                    setCity(data.city || "");
                    setDeliveryFee(data.deliveryFee != null ? String(data.deliveryFee) : "0");
                    setPublished(Boolean(data.published));
                    setShowStoreForm(false);
                }
            })
            .catch(() => {});
    }, [ownerEmail, setStoreProfile]);

    const handleBannerFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setFeedback({ text: "", type: "" });
        if (!file.type.startsWith("image/")) { setFeedback({ text: "Please select a valid image file (PNG, JPG, WebP).", type: "error" }); return; }
        if (file.size > 1.5 * 1024 * 1024) { setFeedback({ text: "Banner image must be under 1.5 MB.", type: "error" }); return; }
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === "string") setBannerUrl(reader.result); };
        reader.readAsDataURL(file);
    };

    const validateStoreForm = () => {
        if (!ownerEmail) return "Owner session not found. Please log in again.";
        if (!storeName.trim() || storeName.trim().length < 2) return "Store name must be at least 2 characters.";
        if (phone.trim() && !isValid10DigitPhone(phone.trim())) return "Invalid phone number — please enter a valid 10-digit phone / WhatsApp number.";
        const feeVal = parseFloat(deliveryFee);
        if (Number.isNaN(feeVal) || feeVal < 0) return "Delivery fee cannot be negative.";
        if (description.trim().length > 1000) return "Store description cannot exceed 1000 characters.";
        return "";
    };

    const handleSaveStore = async (e) => {
        e.preventDefault();
        setFeedback({ text: "", type: "" });
        const errorMsg = validateStoreForm();
        if (errorMsg) { setFeedback({ text: errorMsg, type: "error" }); return; }

        const feeNum = Number((parseFloat(deliveryFee) || 0).toFixed(2));
        const cleanPhone = phone.trim().replace(/\D/g, "");
        setSaving(true);
        try {
            const payload = { ownerEmail, storeName: storeName.trim(), tagline: tagline.trim(), bannerUrl: bannerUrl.trim(), description: description.trim(), category, phone: cleanPhone, city: city.trim(), deliveryFee: feeNum, published };
            const res = await fetch(STORE_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const data = await res.json();
            if (res.ok) {
                const mergedStore = { ...payload, ...data, deliveryFee: data?.deliveryFee != null ? Number(data.deliveryFee) : feeNum };
                setStoreProfile(mergedStore);
                setShowStoreForm(false);
                setFeedback({ text: "Online store settings saved.", type: "success" });
            } else {
                setFeedback({ text: data.message || "Could not save store settings.", type: "error" });
            }
        } catch {
            setFeedback({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleQuickImageFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) { setFeedback({ text: "Please select a valid image file.", type: "error" }); return; }
        if (file.size > 1.5 * 1024 * 1024) { setFeedback({ text: "Image must be under 1.5 MB.", type: "error" }); return; }
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === "string") setQuickImage(reader.result); };
        reader.readAsDataURL(file);
    };

    const handleQuickAddProduct = async (e) => {
        e.preventDefault();
        setFeedback({ text: "", type: "" });
        if (!ownerEmail) { setFeedback({ text: "Owner session not found. Please log in again.", type: "error" }); return; }
        if (quickName.trim().length < 2) { setFeedback({ text: "Product name must be at least 2 characters.", type: "error" }); return; }
        const priceVal = parseFloat(quickPrice);
        if (Number.isNaN(priceVal) || priceVal <= 0) { setFeedback({ text: "Please enter a valid selling price greater than 0.", type: "error" }); return; }

        setQuickSaving(true);
        try {
            const payload = { ownerEmail, productName: quickName.trim(), imageUrl: quickImage.trim(), inStore: true, inStock: quickInStock, available: quickInStock, stockStatus: quickInStock ? "IN_STOCK" : "OUT_OF_STOCK", materialCost: 0, packagingCost: 0, laborCost: 0, overheadCost: 0, totalCost: 0, profitMargin: 0, sellingPrice: Number(priceVal.toFixed(2)), profitPerUnit: 0, estimatedMonthlyUnits: 1 };
            const res = await fetch(PRICING_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const data = await res.json();
            if (res.ok) {
                if (data?.id != null) writeStockMap({ ...readStockMap(), [String(data.id)]: quickInStock });
                if (typeof setSavedItems === "function") setSavedItems((prev) => [{ ...data, inStock: quickInStock }, ...prev]);
                setQuickName(""); setQuickPrice(""); setQuickImage(""); setQuickInStock(true); setShowDirectAddForm(false);
                setFeedback({ text: `"${data.productName}" added directly to your store!`, type: "success" });
            } else {
                setFeedback({ text: data.message || "Could not add product to store.", type: "error" });
            }
        } catch {
            setFeedback({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setQuickSaving(false);
        }
    };

    const handleToggleProductStock = async (item) => {
        const nextStock = !isProductInStock(item);
        setTogglingStockId(item.id);
        setFeedback({ text: "", type: "" });
        try {
            const payload = { ...item, inStock: nextStock, available: nextStock, stockStatus: nextStock ? "IN_STOCK" : "OUT_OF_STOCK" };
            const res = await fetch(`${PRICING_API}/${item.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const data = res.ok ? await res.json() : {};
            if (item?.id != null) writeStockMap({ ...readStockMap(), [String(item.id)]: nextStock });
            if (typeof setSavedItems === "function") {
                setSavedItems((prev) => prev.map((row) => row.id === item.id ? { ...row, ...data, inStock: nextStock, available: nextStock, stockStatus: nextStock ? "IN_STOCK" : "OUT_OF_STOCK" } : row));
            }
            setFeedback({ text: `"${item.productName}" marked as ${nextStock ? "In Stock" : "Out of Stock"}.`, type: "success" });
        } catch {
            if (item?.id != null) writeStockMap({ ...readStockMap(), [String(item.id)]: nextStock });
            if (typeof setSavedItems === "function") setSavedItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, inStock: nextStock } : row)));
            setFeedback({ text: `"${item.productName}" stock status updated locally.`, type: "success" });
        } finally {
            setTogglingStockId(null);
        }
    };

    const storeProducts = savedPricing.filter((item) => item.inStore);
    const activeDeliveryFee = Math.max(parseFloat(deliveryFee) || 0, 0);

    return (
        <div>
            <ProductEditModal item={editingProduct} onClose={() => setEditingProduct(null)} onSaved={(updated) => { if (typeof setSavedItems === "function") setSavedItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row))); }} onFeedback={setFeedback} />

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.65fr) minmax(240px, 1fr)", gap: "18px", alignItems: "start" }}>
                <div className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                        <div>
                            <h3 style={{ color: "#14211b", margin: 0 }}>Storefront Details</h3>
                            <p style={{ fontSize: "13px", color: "#5c6862", margin: "4px 0 0" }}>
                                {hasExistingStore ? "Your live storefront banner and business profile." : "Click Create Store to set up your storefront banner and details."}
                            </p>
                        </div>
                        <button type="button" className={showStoreForm ? "btn-outline" : "btn-sm"} style={{ width: "auto", whiteSpace: "nowrap" }} onClick={() => { setShowStoreForm((prev) => !prev); setFeedback({ text: "", type: "" }); }}>
                            {showStoreForm ? "✕ Close Form" : hasExistingStore ? "✎ Edit Store Details" : "+ Create Store"}
                        </button>
                    </div>

                    {!showStoreForm ? (
                        <div>
                            {bannerUrl.trim() && <img src={bannerUrl.trim()} alt={storeName || "Store Banner"} style={{ width: "100%", maxHeight: "190px", objectFit: "cover", borderRadius: "10px", marginBottom: "12px" }} />}
                            <div className="result-highlight" style={{ textAlign: "left" }}>
                                <span>{category || "Business Store"}</span>
                                <h2 style={{ fontSize: "21px", marginTop: "4px" }}>{storeName.trim() || "Your Store Name"}</h2>
                                <p style={{ fontSize: "13px", color: "#3b5246", marginTop: "4px" }}>{tagline.trim() || "Your tagline will appear here."}</p>
                            </div>
                            {description.trim() && <p style={{ fontSize: "13.5px", color: "#49554f", marginBottom: "12px" }}>{description.trim()}</p>}
                            <div className="breakdown-row"><span>Location</span><strong>{city.trim() || "Not specified"}</strong></div>
                            <div className="breakdown-row"><span>Contact</span><strong>{phone.trim() || "Not specified"}</strong></div>
                            <div className="breakdown-row" style={{ borderBottom: "none" }}>
                                <span>Delivery Fee</span>
                                <strong>{activeDeliveryFee > 0 ? `LKR ${activeDeliveryFee.toFixed(2)}` : "Free / Pickup"}</strong>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSaveStore} noValidate>
                            <label className="form-label">Store Name</label>
                            <input type="text" placeholder="e.g., Sweet Crumb Bakehouse" value={storeName} onChange={(e) => setStoreName(e.target.value)} />

                            <label className="form-label">Short Tagline</label>
                            <input type="text" placeholder="e.g., Freshly baked homemade cakes & pastries" value={tagline} onChange={(e) => setTagline(e.target.value)} />

                            <label className="form-label">Store Banner Image</label>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                                <input type="file" accept="image/*" onChange={handleBannerFileChange} style={{ padding: "6px" }} />
                                <input type="url" placeholder="Or paste a direct image URL (https://...)" value={bannerUrl.startsWith("data:") ? "" : bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} style={{ marginBottom: 0 }} />
                                {bannerUrl && (
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                                        <span style={{ fontSize: "12px", color: "#1b4332" }}>✓ Banner image ready</span>
                                        <button type="button" className="delete-mini-btn" onClick={() => setBannerUrl("")}>Clear Banner</button>
                                    </div>
                                )}
                            </div>

                            <div className="input-row">
                                <div>
                                    <label className="form-label">Business Category</label>
                                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                                        <option value="Food & Bakery">Food & Bakery</option>
                                        <option value="Handmade & Crafts">Handmade & Crafts</option>
                                        <option value="Beauty & Wellness">Beauty & Wellness</option>
                                        <option value="Fashion & Apparel">Fashion & Apparel</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="form-label">City / Area</label>
                                    <input type="text" placeholder="e.g., Homagama" value={city} onChange={(e) => setCity(e.target.value)} />
                                </div>
                            </div>

                            <div className="input-row">
                                <div>
                                    <label className="form-label">Contact / WhatsApp Number (10 digits)</label>
                                    <input type="text" inputMode="numeric" placeholder="e.g., 0771234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
                                </div>
                                <div>
                                    <label className="form-label">Delivery Fee (LKR)</label>
                                    <input type="number" min="0" step="0.01" placeholder="0.00 (Free / Pickup)" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
                                </div>
                            </div>

                            <label className="form-label">About Your Store</label>
                            <textarea placeholder="Tell customers about your story, quality, and delivery options..." value={description} onChange={(e) => setDescription(e.target.value)} />

                            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", marginBottom: "14px", cursor: "pointer" }}>
                                <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} style={{ width: "auto", margin: 0 }} />
                                Publish store to customers
                            </label>

                            <button type="submit" disabled={saving}>{saving ? "Saving Store..." : "Save Online Store"}</button>
                        </form>
                    )}

                    {feedback.text && <p className={`status-msg ${feedback.type}`}>{feedback.text}</p>}
                </div>

                <div className="card" style={{ padding: "18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                        <h3 style={{ color: "#14211b", margin: 0, fontSize: "16px" }}>Store Summary</h3>
                        <span className={`pill ${published ? "answered" : "pending"}`}>{published ? "Published" : "Draft"}</span>
                    </div>
                    <div className="breakdown-row" style={{ fontSize: "13px" }}><span>Store Name</span><strong>{storeName.trim() || "Not set"}</strong></div>
                    <div className="breakdown-row" style={{ fontSize: "13px" }}><span>Category</span><strong>{category || "Not specified"}</strong></div>
                    <div className="breakdown-row" style={{ fontSize: "13px" }}><span>Delivery Fee</span><strong>{activeDeliveryFee > 0 ? `LKR ${activeDeliveryFee.toFixed(2)}` : "Free / Pickup"}</strong></div>
                    <div className="breakdown-row" style={{ fontSize: "13px", borderBottom: "none" }}><span>Store Products</span><strong>{storeProducts.length} Items</strong></div>

                    <div style={{ marginTop: "12px", padding: "12px", borderRadius: "10px", background: "#f4f8f6", border: "1px solid #dfeae4" }}>
                        <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#14211b", marginBottom: "6px" }}>Store Checklist</div>
                        <div style={{ fontSize: "12.5px", color: "#3b5246", marginBottom: "4px" }}>{bannerUrl.trim() ? "✓ Banner image added" : "• Add a banner image"}</div>
                        <div style={{ fontSize: "12.5px", color: "#3b5246", marginBottom: "4px" }}>{description.trim() ? "✓ Store description added" : "• Add a store description"}</div>
                        <div style={{ fontSize: "12.5px", color: "#3b5246" }}>{storeProducts.length > 0 ? `✓ ${storeProducts.length} product(s) ready in store` : "• Add products to start orders"}</div>
                    </div>
                </div>
            </div>

            <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: showDirectAddForm ? "14px" : "0" }}>
                    <div>
                        <h3 style={{ color: "#14211b", marginBottom: "4px" }}>Direct Store Products</h3>
                        <p style={{ fontSize: "13px", color: "#5c6862", margin: 0 }}>Add products straight to your store with a known selling price.</p>
                    </div>
                    <button type="button" className={showDirectAddForm ? "btn-outline" : "btn-sm"} onClick={() => { setShowDirectAddForm((prev) => !prev); setFeedback({ text: "", type: "" }); }}>
                        {showDirectAddForm ? "✕ Close Form" : "+ Add Product Directly"}
                    </button>
                </div>

                {showDirectAddForm && (
                    <form onSubmit={handleQuickAddProduct} noValidate>
                        <div className="input-row">
                            <div>
                                <label className="form-label">Product Name</label>
                                <input type="text" placeholder="e.g., Vanilla Cupcake Box (6 pcs)" value={quickName} onChange={(e) => setQuickName(e.target.value)} />
                            </div>
                            <div>
                                <label className="form-label">Selling Price (LKR)</label>
                                <input type="number" step="0.01" placeholder="e.g., 1500.00" value={quickPrice} onChange={(e) => setQuickPrice(e.target.value)} />
                            </div>
                        </div>

                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", marginBottom: "12px", cursor: "pointer" }}>
                            <input type="checkbox" checked={quickInStock} onChange={(e) => setQuickInStock(e.target.checked)} style={{ width: "auto", margin: 0 }} />
                            Available in stock (customers can order)
                        </label>

                        <label className="form-label">Product Image (Optional)</label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
                            <input type="file" accept="image/*" onChange={handleQuickImageFile} style={{ padding: "6px" }} />
                            <input type="url" placeholder="Or paste an image URL (https://...)" value={quickImage.startsWith("data:") ? "" : quickImage} onChange={(e) => setQuickImage(e.target.value)} style={{ marginBottom: 0 }} />
                            {quickImage && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                                    <span style={{ fontSize: "12px", color: "#1b4332" }}>✓ Image attached</span>
                                    <button type="button" className="delete-mini-btn" onClick={() => setQuickImage("")}>Clear Image</button>
                                </div>
                            )}
                        </div>

                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            <button type="submit" disabled={quickSaving}>{quickSaving ? "Adding to Store..." : "+ Add Directly to Store"}</button>
                            <button type="button" className="btn-outline" onClick={() => { setShowDirectAddForm(false); setQuickName(""); setQuickPrice(""); setQuickImage(""); setQuickInStock(true); }}>Cancel</button>
                        </div>
                    </form>
                )}
            </div>

            <div className="card">
                <h3 style={{ color: "#14211b", marginBottom: "6px" }}>Your Store Catalog ({storeProducts.length})</h3>
                <p style={{ fontSize: "13px", color: "#5c6862" }}>Items you added using + Add to Store in Smart Pricing Calculator or Direct Store Products.</p>

                {storeProducts.length === 0 ? (
                    <p style={{ marginTop: "12px", fontSize: "14px", color: "#6c7872" }}>No products added to your store yet. Use + Add to Store in Smart Pricing Calculator.</p>
                ) : (
                    <table className="saved-table">
                        <thead>
                        <tr><th>Product</th><th>Category</th><th>Selling Price</th><th>Stock Status</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                        {storeProducts.map((item) => {
                            const inStock = isProductInStock(item);
                            return (
                                <tr key={item.id}>
                                    <td>
                                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                            {item.imageUrl && <img src={item.imageUrl} alt={item.productName} style={{ width: "38px", height: "38px", objectFit: "cover", borderRadius: "6px" }} />}
                                            <strong>{item.productName}</strong>
                                        </div>
                                    </td>
                                    <td>{category}</td>
                                    <td style={{ fontWeight: 700, color: "#14211b" }}>LKR {Number(item.sellingPrice).toFixed(2)}</td>
                                    <td>
                                        <button
                                            type="button"
                                            disabled={togglingStockId === item.id}
                                            onClick={() => handleToggleProductStock(item)}
                                            style={{ width: "auto", padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 600, cursor: "pointer", border: inStock ? "1px solid #95d5b2" : "1px solid #f5c2c7", background: inStock ? "#edf7f1" : "#fff5f5", color: inStock ? "#1b4332" : "#b91c1c" }}
                                            title="Click to toggle stock availability"
                                        >
                                            {togglingStockId === item.id ? "..." : inStock ? "● In Stock" : "● Out of Stock"}
                                        </button>
                                    </td>
                                    <td>
                                        <button type="button" className="btn-outline" style={{ padding: "5px 10px", fontSize: "12px" }} onClick={() => setEditingProduct(item)}>Edit</button>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

function BloomPathDefaultThumb() {
    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px", color: "#1b4332" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#d8f3dc", border: "1px solid #b7e4c7", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "20px", color: "#1b4332" }}>B</div>
            <span style={{ fontSize: "11.5px", fontWeight: 600, letterSpacing: "0.02em", color: "#3b5246" }}>BloomPath</span>
        </div>
    );
}

function PublicStorefrontView({ store, user, lang = "en", onRequireCustomerRegister, onBack }) {
    const [products, setProducts] = useState([]);
    const [selectedProductId, setSelectedProductId] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerAddress, setCustomerAddress] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [submitting, setSubmitting] = useState(false);
    const [orderMsg, setOrderMsg] = useState({ text: "", type: "" });
    const [fetchedFee, setFetchedFee] = useState(null);

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [cardHolder, setCardHolder] = useState("");
    const [cardNumber, setCardNumber] = useState("");
    const [cardExpiry, setCardExpiry] = useState("");
    const [cardCvv, setCardCvv] = useState("");
    const [paymentError, setPaymentError] = useState("");

    const isSinhala = lang === "si";
    const isOwnStore = Boolean(user) && safeGetEmail({ email: store?.ownerEmail }) === safeGetEmail(user);

    useEffect(() => {
        if (!store?.ownerEmail) return;
        setSelectedProductId("");
        setOrderMsg({ text: "", type: "" });
        setShowPaymentModal(false);

        fetch(`${STORE_API}/${encodeURIComponent(store.ownerEmail)}/products`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => { if (Array.isArray(data)) setProducts(data); })
            .catch(() => {});

        fetch(`${STORE_API}/${encodeURIComponent(store.ownerEmail)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data && data.deliveryFee != null) {
                    setFetchedFee(Math.max(Number(data.deliveryFee) || 0, 0));
                }
            })
            .catch(() => {});
    }, [store]);

    useEffect(() => {
        if (user) {
            const email = safeGetEmail(user);
            setCustomerName(user.name || "");
            setCardHolder(user.name || "");
            setCustomerPhone(localStorage.getItem(`bloompathCustomerPhone_${email}`) || user.phone || "");
            setCustomerAddress(localStorage.getItem(`bloompathCustomerAddress_${email}`) || user.address || "");
        }
    }, [user]);

    const deliveryFee = Math.max(Number(store?.deliveryFee ?? fetchedFee ?? 0) || 0, 0);
    const chosenProduct = products.find((p) => String(p.id) === String(selectedProductId));
    const chosenInStock = chosenProduct ? isProductInStock(chosenProduct) : false;
    const unitPrice = chosenProduct && chosenInStock ? Number(chosenProduct.sellingPrice) || 0 : 0;
    const qtyNum = Math.max(parseInt(quantity || "1", 10) || 1, 1);
    const itemsSubtotal = unitPrice * qtyNum;
    const estimatedTotal = itemsSubtotal + deliveryFee;

    const handleProductClick = (product) => {
        const idStr = String(product?.id);
        setOrderMsg({ text: "", type: "" });
        if (!isProductInStock(product)) {
            setOrderMsg({ text: isSinhala ? `"${product.productName}" දැනට තොග අවසන් (Out of Stock) බැවින් ඇණවුම් කළ නොහැක.` : `"${product.productName}" is currently Out of Stock.`, type: "error" });
            return;
        }
        if (isOwnStore) {
            setOrderMsg({ text: isSinhala ? "මෙය ඔබේම වෙළඳසැලයි — ඔබේම store එකෙන් ඇණවුම් කළ නොහැක." : "This is your own store — you cannot place an order from your own store.", type: "error" });
            return;
        }
        if (!user) { onRequireCustomerRegister?.(store); return; }
        if (String(selectedProductId) === idStr) { setSelectedProductId(""); return; }
        setSelectedProductId(idStr);
        setTimeout(() => document.getElementById("store-order-section")?.scrollIntoView({ behavior: "smooth" }), 60);
    };

    const handleOpenPaymentModal = (e) => {
        e.preventDefault();
        setOrderMsg({ text: "", type: "" });
        const cEmail = safeGetEmail(user);
        if (!user || !cEmail) { onRequireCustomerRegister?.(store); return; }
        if (isOwnStore) { setOrderMsg({ text: isSinhala ? "ඔබේම වෙළඳසැලෙන් ඇණවුම් කළ නොහැක." : "You cannot place an order from your own store.", type: "error" }); return; }
        if (!chosenProduct) { setOrderMsg({ text: isSinhala ? "කරුණාකර භාණ්ඩයක් තෝරන්න." : "Please select a product first.", type: "error" }); return; }
        if (!chosenInStock) { setOrderMsg({ text: isSinhala ? `"${chosenProduct.productName}" දැනට තොග අවසන් බැවින් ඇණවුම් කළ නොහැක.` : `"${chosenProduct.productName}" is Out of Stock and cannot be ordered.`, type: "error" }); return; }
        if (customerName.trim().length < 2) { setOrderMsg({ text: isSinhala ? "කරුණාකර ඔබේ නම ඇතුළත් කරන්න." : "Please enter your name.", type: "error" }); return; }
        if (!isValid10DigitPhone(customerPhone.trim())) {
            setOrderMsg({
                text: isSinhala
                    ? "වලංගු නොවන දුරකථන අංකයකි — කරුණාකර අංක 10ක දුරකථන / WhatsApp අංකයක් ඇතුළත් කරන්න."
                    : "Invalid phone number — please enter a valid 10-digit phone / WhatsApp number.",
                type: "error",
            });
            return;
        }

        setPaymentMethod("COD");
        setPaymentError("");
        setShowPaymentModal(true);
    };

    const formatCardNumber = (val) => {
        const digits = val.replace(/\D/g, "").slice(0, 16);
        return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    };

    const formatExpiry = (val) => {
        const digits = val.replace(/\D/g, "").slice(0, 4);
        if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
        return digits;
    };

    const handleConfirmPaymentAndOrder = async (e) => {
        e.preventDefault();
        setPaymentError("");

        let paymentLabel = "Cash on Delivery (COD)";
        if (paymentMethod === "CARD") {
            const rawDigits = cardNumber.replace(/\s+/g, "");
            if (cardHolder.trim().length < 2) {
                setPaymentError(isSinhala ? "කාඩ්පත් හිමියාගේ නම ඇතුළත් කරන්න." : "Please enter the cardholder name.");
                return;
            }
            if (rawDigits.length !== 16) {
                setPaymentError(isSinhala ? "අංක 16ක වලංගු කාඩ්පත් අංකයක් ඇතුළත් කරන්න." : "Please enter a valid 16-digit card number.");
                return;
            }
            if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
                setPaymentError(isSinhala ? "කල් ඉකුත් වීමේ දිනය (MM/YY) නිවැරදිව ඇතුළත් කරන්න." : "Please enter a valid expiry date (MM/YY).");
                return;
            }
            if (!/^\d{3,4}$/.test(cardCvv.trim())) {
                setPaymentError(isSinhala ? "වලංගු CVV අංකය ඇතුළත් කරන්න." : "Please enter a valid 3 or 4-digit CVV.");
                return;
            }
            paymentLabel = `Card Payment (•••• ${rawDigits.slice(-4)})`;
        }

        const cEmail = safeGetEmail(user);
        const cleanPhone = customerPhone.trim().replace(/\D/g, "");
        const resolvedOwnerEmail = (store?.ownerEmail || store?.owner_email || store?.email || "").toString().trim().toLowerCase();
        setSubmitting(true);
        const savedLocalOrders = safeReadArray("bloompathPlacedOrders");

        const createdOrderRecord = {
            id: `ORD-${Date.now()}`,
            ownerEmail: resolvedOwnerEmail,
            storeName: store?.storeName || "Store",
            customerEmail: cEmail,
            customerName: customerName.trim(),
            customerPhone: cleanPhone,
            customerAddress: customerAddress.trim(),
            productName: chosenProduct.productName,
            quantity: qtyNum,
            unitPrice,
            deliveryFee,
            totalAmount: estimatedTotal,
            paymentMethod: paymentLabel,
            status: "PENDING",
            createdAt: new Date().toISOString(),
        };

        const destinationLabel = String(user?.role || "").toUpperCase() === "OWNER" ? "My Purchases" : "Customer Profile";

        try {
            localStorage.setItem(`bloompathCustomerPhone_${cEmail}`, cleanPhone);
            localStorage.setItem(`bloompathCustomerAddress_${cEmail}`, customerAddress.trim());

            const res = await fetch(ORDERS_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ownerEmail: resolvedOwnerEmail,
                    customerEmail: cEmail,
                    customerName: customerName.trim(),
                    customerPhone: cleanPhone,
                    customerAddress: customerAddress.trim(),
                    productName: chosenProduct.productName,
                    quantity: qtyNum,
                    unitPrice,
                    deliveryFee,
                    totalAmount: estimatedTotal,
                    paymentMethod: paymentLabel,
                }),
            });

            let data = {};
            try { data = await res.json(); } catch {}

            const finalRecord = {
                ...createdOrderRecord,
                id: data?.id ?? createdOrderRecord.id,
                status: data?.status || "PENDING",
                totalAmount: data?.totalAmount ?? estimatedTotal,
                paymentMethod: data?.paymentMethod || paymentLabel,
            };

            localStorage.setItem("bloompathPlacedOrders", JSON.stringify([finalRecord, ...savedLocalOrders]));
            const formattedTotal = estimatedTotal.toFixed(2);
            setOrderMsg({
                text: isSinhala
                    ? `ඇණවුම සාර්ථකව යොමු කරන ලදී! (${qtyNum} × ${chosenProduct.productName} | මුළු මුදල: LKR ${formattedTotal} | ${paymentLabel}) — ${destinationLabel} තුළ බැලිය හැක.`
                    : `Order placed for ${qtyNum} × ${chosenProduct.productName} (Total: LKR ${formattedTotal} via ${paymentLabel})! View it in ${destinationLabel}.`,
                type: "success",
            });
            setShowPaymentModal(false);
            setCardNumber("");
            setCardExpiry("");
            setCardCvv("");
            setQuantity(1);
            setSelectedProductId("");
        } catch {
            localStorage.setItem("bloompathPlacedOrders", JSON.stringify([createdOrderRecord, ...savedLocalOrders]));
            setOrderMsg({
                text: isSinhala
                    ? `ඇණවුම සටහන් කරන ලදී (${qtyNum} × ${chosenProduct.productName} | ${paymentLabel}). ${destinationLabel} තුළ බලන්න.`
                    : `Order recorded for ${qtyNum} × ${chosenProduct.productName} (${paymentLabel}). View it in ${destinationLabel}.`,
                type: "success",
            });
            setShowPaymentModal(false);
            setCardNumber("");
            setCardExpiry("");
            setCardCvv("");
            setQuantity(1);
            setSelectedProductId("");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="section-wrap">
            {onBack && (
                <button type="button" className="btn-outline" style={{ marginBottom: "16px", width: "auto" }} onClick={onBack}>
                    ← {isSinhala ? "වෙළඳසැල් වෙත" : "Back to Stores"}
                </button>
            )}

            <div className="card" style={{ marginBottom: "20px" }}>
                {store.bannerUrl && <img src={store.bannerUrl} alt={store.storeName} style={{ width: "100%", maxHeight: "240px", objectFit: "cover", borderRadius: "10px", marginBottom: "14px" }} />}
                <span className="feature-badge">{store.category || "Storefront"}</span>
                <h2 style={{ marginTop: "8px", color: "#14211b" }}>{store.storeName}</h2>
                {store.tagline && <p style={{ color: "#3b5246", marginTop: "4px" }}>{store.tagline}</p>}
                {store.description && <p style={{ fontSize: "14px", color: "#55625b", marginTop: "8px" }}>{store.description}</p>}
                <div style={{ fontSize: "13px", color: "#5c6862", marginTop: "10px" }}>
                    {store.city && <span>📍 {store.city}</span>}
                    {store.phone && <span style={{ marginLeft: "14px" }}>📞 {store.phone}</span>}
                    <span style={{ marginLeft: "14px" }}>
                        🚚 {isSinhala ? "බෙදාහැරීම" : "Delivery"}: <strong>{deliveryFee > 0 ? `LKR ${deliveryFee.toFixed(2)}` : isSinhala ? "නොමිලේ / Pickup" : "Free / Pickup"}</strong>
                    </span>
                </div>
            </div>

            <div className="card" style={{ marginBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
                    <h3 style={{ margin: 0, color: "#14211b" }}>{isSinhala ? "වෙළඳසැලේ භාණ්ඩ" : "Store Products"} ({products.length})</h3>
                    <span style={{ fontSize: "12.5px", color: "#5c6862" }}>
                        {isOwnStore ? (isSinhala ? "මෙය ඔබේම වෙළඳසැලයි" : "Viewing your own store catalog") : user ? (isSinhala ? "ඇණවුම් කිරීමට භාණ්ඩයක් තෝරන්න • ඉවත් කිරීමට නැවත click කරන්න" : "Click an in-stock product to open order form • Click again to unselect") : (isSinhala ? "ඇණවුම් කිරීමට භාණ්ඩයක් තෝරා ලියාපදිංචි වන්න" : "Click an in-stock product to register & place an order")}
                    </span>
                </div>

                {products.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872" }}>{isSinhala ? "මෙම වෙළඳසැලේ තවම භාණ්ඩ ඇතුළත් කර නැත." : "No products listed in this store yet."}</p>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))", gap: "16px" }}>
                        {products.map((prod) => {
                            const inStock = isProductInStock(prod);
                            const canOrder = inStock && !isOwnStore;
                            const isSelected = canOrder && String(prod.id) === String(selectedProductId);
                            return (
                                <div key={prod.id} onClick={() => handleProductClick(prod)} style={{ cursor: canOrder ? "pointer" : "not-allowed", opacity: inStock ? 1 : 0.78, background: "#ffffff", border: isSelected ? "2px solid #1b4332" : "1px solid #e3ebe6", borderRadius: "10px", overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "space-between", transition: "transform 0.15s ease, box-shadow 0.15s ease" }}>
                                    <div>
                                        <div style={{ width: "100%", height: "175px", background: "#f3f7f5", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                                            {prod.imageUrl ? <img src={prod.imageUrl} alt={prod.productName} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <BloomPathDefaultThumb />}
                                        </div>
                                        <div style={{ padding: "12px 12px 6px" }}>
                                            <div style={{ marginBottom: "6px" }}>
                                                <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "999px", fontSize: "11px", fontWeight: 700, background: inStock ? "#edf7f1" : "#fff5f5", color: inStock ? "#1b4332" : "#b91c1c", border: inStock ? "1px solid #b7e4c7" : "1px solid #f5c2c7" }}>
                                                    {inStock ? (isSinhala ? "තොග ඇත" : "In Stock") : (isSinhala ? "තොග අවසන්" : "Out of Stock")}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: "14.5px", fontWeight: 600, color: "#14211b", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: "40px" }}>{prod.productName}</div>
                                            <div style={{ marginTop: "8px", fontSize: "17px", fontWeight: 700, color: "#d95d1e" }}>
                                                LKR {Number(prod.sellingPrice).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </div>
                                            <div style={{ marginTop: "4px", fontSize: "12px", color: "#65736c" }}>
                                                {store.category || "Handmade"} • {inStock ? (isSinhala ? "ඇණවුම් කළ හැක" : "Fresh Order") : (isSinhala ? "දැනට ලබාගත නොහැක" : "Currently Unavailable")}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ padding: "8px 12px 12px" }}>
                                        <button type="button" disabled={!canOrder} className={!canOrder ? "btn-outline" : isSelected ? "delete-mini-btn" : "btn-outline"} style={{ width: "100%", padding: "8px 12px", fontWeight: 600 }} onClick={(e) => { e.stopPropagation(); handleProductClick(prod); }}>
                                            {isOwnStore ? (isSinhala ? "ඔබේ වෙළඳසැල" : "Your Store") : !inStock ? (isSinhala ? "තොග අවසන්" : "Out of Stock") : !user ? (isSinhala ? "ඇණවුම් කිරීමට ලියාපදිංචි වන්න" : "Register to Order") : isSelected ? (isSinhala ? "ඇණවුම ඉවත් කරන්න" : "Remove Order") : (isSinhala ? "ඇණවුම් කිරීමට තෝරන්න" : "Select to Order")}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {user && !isOwnStore && chosenProduct && chosenInStock ? (
                <div id="store-order-section" className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <div>
                            <h3 style={{ margin: 0, color: "#14211b" }}>{isSinhala ? "ඔබේ ඇණවුම යොමු කරන්න" : "Place Your Order"}</h3>
                            <p style={{ fontSize: "13px", color: "#5c6862", margin: "4px 0 0" }}>
                                {isSinhala ? "තෝරාගත් භාණ්ඩය:" : "Ordering"} <strong>{chosenProduct.productName}</strong> — <strong>{store.storeName}</strong>.
                            </p>
                        </div>
                        <button type="button" className="delete-mini-btn" onClick={() => setSelectedProductId("")}>{isSinhala ? "අවලංගු කරන්න" : "Cancel"}</button>
                    </div>

                    <form onSubmit={handleOpenPaymentModal} noValidate>
                        <div className="input-row">
                            <div>
                                <label className="form-label">{isSinhala ? "ඔබේ නම" : "Your Name"}</label>
                                <input type="text" placeholder={isSinhala ? "උදා: කසුනි පෙරේරා" : "e.g., Kasuni Perera"} value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
                            </div>
                            <div>
                                <label className="form-label">{isSinhala ? "දුරකථන / WhatsApp (අංක 10)" : "Phone / WhatsApp (10 digits)"}</label>
                                <input type="text" inputMode="numeric" placeholder="e.g., 0712345678" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required />
                            </div>
                        </div>

                        <div className="input-row">
                            <div>
                                <label className="form-label">{isSinhala ? "ප්‍රමාණය (Quantity)" : "Quantity"}</label>
                                <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                            </div>
                            <div>
                                <label className="form-label">{isSinhala ? "බෙදාහැරීමේ ලිපිනය / සටහන්" : "Delivery Address / Notes"}</label>
                                <input type="text" placeholder={isSinhala ? "බෙදාහැරීමේ ලිපිනය හෝ සටහන්..." : "Delivery address or notes..."} value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
                            </div>
                        </div>

                        <div className="breakdown-row">
                            <span>{isSinhala ? "භාණ්ඩවල එකතුව" : "Items Subtotal"} ({chosenProduct.productName} × {qtyNum})</span>
                            <strong>LKR {itemsSubtotal.toFixed(2)}</strong>
                        </div>
                        <div className="breakdown-row">
                            <span>{isSinhala ? "බෙදාහැරීමේ ගාස්තුව" : "Store Delivery Fee"}</span>
                            <strong>{deliveryFee > 0 ? `LKR ${deliveryFee.toFixed(2)}` : isSinhala ? "නොමිලේ / Pickup" : "Free / Pickup"}</strong>
                        </div>
                        <div className="breakdown-row" style={{ marginBottom: "14px" }}>
                            <span>{isSinhala ? "ඇස්තමේන්තුගත මුළු මුදල" : "Estimated Total"}</span>
                            <strong style={{ color: "#1b4332", fontSize: "16px" }}>LKR {estimatedTotal.toFixed(2)}</strong>
                        </div>

                        <button type="submit">
                            {isSinhala ? "ඇණවුම යොමු කරන්න (Submit Order)" : "Submit Order"}
                        </button>
                    </form>
                </div>
            ) : null}

            {showPaymentModal && chosenProduct && (
                <div
                    style={{ position: "fixed", inset: 0, background: "rgba(15, 28, 22, 0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 1000 }}
                    onClick={() => !submitting && setShowPaymentModal(false)}
                >
                    <div
                        className="card"
                        style={{ width: "100%", maxWidth: "460px", margin: 0, maxHeight: "90vh", overflowY: "auto" }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                            <div>
                                <h3 style={{ margin: 0, color: "#14211b" }}>
                                    {isSinhala ? "ගෙවීමේ ක්‍රමය තෝරන්න" : "Select Payment Method"}
                                </h3>
                                <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "#5c6862" }}>
                                    {isSinhala ? "ගෙවිය යුතු මුළු මුදල:" : "Total Amount:"}{" "}
                                    <strong style={{ color: "#1b4332" }}>LKR {estimatedTotal.toFixed(2)}</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                className="delete-mini-btn"
                                disabled={submitting}
                                onClick={() => setShowPaymentModal(false)}
                            >
                                ✕
                            </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                            <button
                                type="button"
                                onClick={() => { setPaymentMethod("COD"); setPaymentError(""); }}
                                style={{
                                    padding: "14px 10px",
                                    borderRadius: "10px",
                                    border: paymentMethod === "COD" ? "2px solid #1b4332" : "1px solid #d5e2db",
                                    background: paymentMethod === "COD" ? "#edf7f1" : "#ffffff",
                                    color: "#14211b",
                                    fontWeight: 700,
                                    fontSize: "13.5px",
                                    cursor: "pointer",
                                    textAlign: "center",
                                }}
                            >
                                <div style={{ fontSize: "20px", marginBottom: "4px" }}>💵</div>
                                {isSinhala ? "Cash on Delivery" : "Cash on Delivery"}
                            </button>

                            <button
                                type="button"
                                onClick={() => { setPaymentMethod("CARD"); setPaymentError(""); }}
                                style={{
                                    padding: "14px 10px",
                                    borderRadius: "10px",
                                    border: paymentMethod === "CARD" ? "2px solid #1b4332" : "1px solid #d5e2db",
                                    background: paymentMethod === "CARD" ? "#edf7f1" : "#ffffff",
                                    color: "#14211b",
                                    fontWeight: 700,
                                    fontSize: "13.5px",
                                    cursor: "pointer",
                                    textAlign: "center",
                                }}
                            >
                                <div style={{ fontSize: "20px", marginBottom: "4px" }}>💳</div>
                                {isSinhala ? "Card Payment" : "Card Payment"}
                            </button>
                        </div>

                        <form onSubmit={handleConfirmPaymentAndOrder} noValidate>
                            {paymentMethod === "COD" ? (
                                <div style={{ padding: "14px", borderRadius: "10px", background: "#f6faf8", border: "1px solid #d5e2db", marginBottom: "16px", fontSize: "13.5px", color: "#3b5246" }}>
                                    <strong>💵 Cash on Delivery (COD)</strong>
                                    <p style={{ margin: "6px 0 0", lineHeight: 1.5 }}>
                                        {isSinhala
                                            ? `භාණ්ඩය ඔබේ ලිපිනයට ලැබුණු පසු LKR ${estimatedTotal.toFixed(2)} මුදල ගෙවන්න.`
                                            : `Pay LKR ${estimatedTotal.toFixed(2)} in cash when your order is delivered to your address.`}
                                    </p>
                                </div>
                            ) : (
                                <div style={{ padding: "14px", borderRadius: "10px", background: "#f8fbf9", border: "1px solid #d5e2db", marginBottom: "16px" }}>
                                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#1b4332", marginBottom: "10px" }}>
                                        💳 {isSinhala ? "කාඩ්පත් විස්තර ඇතුළත් කරන්න" : "Enter Card Details"}
                                    </div>

                                    <label className="form-label">{isSinhala ? "කාඩ්පත් හිමියාගේ නම" : "Cardholder Name"}</label>
                                    <input
                                        type="text"
                                        placeholder="e.g., Kasuni Perera"
                                        value={cardHolder}
                                        onChange={(e) => setCardHolder(e.target.value)}
                                    />

                                    <label className="form-label">{isSinhala ? "කාඩ්පත් අංකය" : "Card Number"}</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="1234 5678 9012 3456"
                                        value={cardNumber}
                                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                    />

                                    <div className="input-row">
                                        <div>
                                            <label className="form-label">{isSinhala ? "කල් ඉකුත් වීම (MM/YY)" : "Expiry (MM/YY)"}</label>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder="MM/YY"
                                                value={cardExpiry}
                                                onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                                            />
                                        </div>
                                        <div>
                                            <label className="form-label">CVV</label>
                                            <input
                                                type="password"
                                                inputMode="numeric"
                                                maxLength={4}
                                                placeholder="123"
                                                value={cardCvv}
                                                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {paymentError && <p className="status-msg error" style={{ marginBottom: "12px" }}>{paymentError}</p>}

                            <div style={{ display: "flex", gap: "10px" }}>
                                <button type="submit" disabled={submitting}>
                                    {submitting
                                        ? isSinhala ? "ඇණවුම යවමින්..." : "Placing Order..."
                                        : paymentMethod === "COD"
                                            ? isSinhala ? "COD මගින් ඇණවුම තහවුරු කරන්න" : "Confirm Order (COD)"
                                            : isSinhala ? `LKR ${estimatedTotal.toFixed(2)} ගෙවා ඇණවුම් කරන්න` : `Pay LKR ${estimatedTotal.toFixed(2)} & Order`}
                                </button>
                                <button
                                    type="button"
                                    className="btn-outline"
                                    disabled={submitting}
                                    onClick={() => setShowPaymentModal(false)}
                                >
                                    {isSinhala ? "ආපසු" : "Back"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {orderMsg.text && <div className="card"><p className={`status-msg ${orderMsg.type}`}>{orderMsg.text}</p></div>}
        </section>
    );
}

function OrderManagementSection({ user, storeProfile }) {
    const ownerEmail = safeGetEmail(user);
    const [orders, setOrders] = useState([]);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [updatingId, setUpdatingId] = useState(null);
    const [feedback, setFeedback] = useState({ text: "", type: "" });
    const [replyDrafts, setReplyDrafts] = useState({});
    const [replyingId, setReplyingId] = useState(null);

    useEffect(() => {
        if (!ownerEmail) return;
        fetch(`${ORDERS_API}/${encodeURIComponent(ownerEmail)}`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setOrders(data);
            })
            .catch(() => setFeedback({ text: "Could not load orders.", type: "error" }));
    }, [ownerEmail]);

    const isFinalStatus = (st) => {
        const normalized = String(st || "").toUpperCase();
        return normalized === "DELIVERED" || normalized === "CANCELLED";
    };

    const pushCustomerNotification = (orderObj, nextStatus) => {
        const matchedLocalOrder = safeReadArray("bloompathPlacedOrders").find(
            (o) =>
                String(o.id) === String(orderObj?.id) ||
                (o.productName === orderObj?.productName &&
                    o.customerName === orderObj?.customerName)
        );
        const custEmail = safeGetEmail({
            email: orderObj?.customerEmail || matchedLocalOrder?.customerEmail || "",
        });
        if (!custEmail) return;

        const storeLabel =
            orderObj?.storeName ||
            matchedLocalOrder?.storeName ||
            storeProfile?.storeName ||
            ownerEmail;
        const prodLabel = orderObj?.productName || "your item";
        const qty = Math.max(Number(orderObj?.quantity) || 1, 1);

        const orderFee = Number(orderObj?.deliveryFee ?? matchedLocalOrder?.deliveryFee);
        const storeFee = Number(storeProfile?.deliveryFee);
        const deliveryFee =
            !Number.isNaN(orderFee) && orderFee > 0
                ? orderFee
                : !Number.isNaN(storeFee) && storeFee > 0
                    ? storeFee
                    : 0;

        const rawUnitPrice = Number(orderObj?.unitPrice ?? matchedLocalOrder?.unitPrice) || 0;
        const rawTotal =
            Number(
                orderObj?.totalAmount ?? orderObj?.totalPrice ?? matchedLocalOrder?.totalAmount
            ) || 0;
        const baseSubtotal = rawUnitPrice > 0 ? rawUnitPrice * qty : rawTotal;
        const unitPrice = rawUnitPrice > 0 ? rawUnitPrice : baseSubtotal / qty;
        const subtotal = unitPrice * qty;
        const grandTotal = subtotal + deliveryFee;

        const receipt = {
            receiptNo: `RCP-${orderObj?.id || Date.now()}`,
            date: new Date().toLocaleString(),
            storeName: storeLabel,
            storePhone: storeProfile?.phone || "",
            storeCity: storeProfile?.city || "",
            customerName:
                orderObj?.customerName || matchedLocalOrder?.customerName || "Customer",
            customerPhone:
                orderObj?.customerPhone || matchedLocalOrder?.customerPhone || "",
            customerAddress:
                orderObj?.customerAddress ||
                matchedLocalOrder?.customerAddress ||
                "Pickup / Not specified",
            productName: prodLabel,
            quantity: qty,
            unitPrice,
            subtotal,
            deliveryFee,
            grandTotal,
            status: nextStatus,
        };

        const newNotif = {
            id: `${orderObj?.id || Date.now()}_${nextStatus}_${Date.now()}`,
            orderId: orderObj?.id,
            customerEmail: custEmail,
            storeName: storeLabel,
            status: nextStatus,
            message:
                nextStatus === "CONFIRMED"
                    ? `Order Confirmed! Receipt #${receipt.receiptNo} for ${prodLabel} (${qty} × LKR ${unitPrice.toFixed(
                        2
                    )}) + Delivery LKR ${deliveryFee.toFixed(2)} = Total LKR ${grandTotal.toFixed(
                        2
                    )}.`
                    : `Your order for ${prodLabel} at ${storeLabel} is now ${nextStatus}.`,
            receipt: nextStatus === "CONFIRMED" ? receipt : null,
            createdAt: new Date().toISOString(),
            read: false,
        };

        localStorage.setItem(
            "bloompathCustomerNotifications",
            JSON.stringify([newNotif, ...safeReadArray("bloompathCustomerNotifications")])
        );
        window.dispatchEvent(new Event("bloompath-notifications-updated"));
    };

    const handleStatusChange = async (order, nextStatus) => {
        if (isFinalStatus(order.status)) {
            setFeedback({
                text: `Order #${order.id} is already ${String(order.status).toUpperCase()} and cannot be changed.`,
                type: "error",
            });
            return;
        }

        const orderId = order.id;
        setFeedback({ text: "", type: "" });
        setUpdatingId(orderId);
        try {
            const res = await fetch(`${ORDERS_API}/${orderId}/status`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });
            let data = {};
            try {
                data = await res.json();
            } catch {}

            if (res.ok) {
                const resolvedStatus = String(
                    data?.status || data?.orderStatus || nextStatus
                ).toUpperCase();
                const updatedOrder = {
                    ...order,
                    ...data,
                    customerEmail: data?.customerEmail || order?.customerEmail || "",
                    status: resolvedStatus,
                };
                setOrders((prev) =>
                    prev.map((o) => (String(o.id) === String(orderId) ? updatedOrder : o))
                );
                const updatedLocalOrders = safeReadArray("bloompathPlacedOrders").map((ord) =>
                    String(ord.id) === String(orderId) ||
                    (ord.customerName === order.customerName &&
                        ord.productName === order.productName)
                        ? { ...ord, status: resolvedStatus }
                        : ord
                );
                localStorage.setItem(
                    "bloompathPlacedOrders",
                    JSON.stringify(updatedLocalOrders)
                );
                pushCustomerNotification(updatedOrder, resolvedStatus);
                setFeedback({
                    text: `Order #${orderId} updated to ${resolvedStatus}${
                        isFinalStatus(resolvedStatus) ? " (Finalized & Locked)" : ""
                    } & customer notification sent.`,
                    type: "success",
                });
            } else {
                setFeedback({
                    text: data.message || `Could not update status (HTTP ${res.status}).`,
                    type: "error",
                });
            }
        } catch {
            setFeedback({ text: "Cannot connect to backend server.", type: "error" });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleSendOwnerReply = async (order) => {
        const ownerReply = (replyDrafts[order.id] ?? order.ownerReply ?? "").trim();
        if (!ownerReply) return;

        setReplyingId(order.id);
        setFeedback({ text: "", type: "" });

        try {
            const res = await fetch(`${ORDERS_API}/${order.id}/reply`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ownerReply }),
            });

            let updated = { ...order, ownerReply };
            if (res.ok) {
                const serverJson = await res.json();
                updated = { ...order, ...serverJson, ownerReply: serverJson?.ownerReply ?? ownerReply };
            }

            setOrders((prev) =>
                prev.map((item) => (item.id === order.id ? { ...item, ...updated } : item))
            );

            const allNotifs = safeReadArray("bloompathCustomerNotifications").map((n) =>
                String(n.orderId) === String(order.id)
                    ? { ...n, ownerReply: updated.ownerReply }
                    : n
            );
            localStorage.setItem("bloompathCustomerNotifications", JSON.stringify(allNotifs));
            window.dispatchEvent(new Event("bloompath-notifications-updated"));

            setFeedback({ text: `Reply saved for Order #${order.id}`, type: "success" });
        } catch (err) {
            setFeedback({ text: err.message || "Failed to save reply", type: "error" });
        } finally {
            setReplyingId(null);
        }
    };

    const ordersWithFeedback = orders.filter((o) => Boolean(o.customerFeedback));
    const filteredOrders = orders.filter(
        (o) => statusFilter === "ALL" || (o.status || "PENDING").toUpperCase() === statusFilter
    );
    const pendingCount = orders.filter(
        (o) => (o.status || "PENDING").toUpperCase() === "PENDING"
    ).length;
    const deliveredCount = orders.filter(
        (o) => (o.status || "").toUpperCase() === "DELIVERED"
    ).length;

    return (
        <div>
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">Total Orders</div>
                    <div className="kpi-value">{orders.length}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Pending Orders</div>
                    <div className="kpi-value">{pendingCount}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Delivered</div>
                    <div className="kpi-value">{deliveredCount}</div>
                </div>
            </div>

            {ordersWithFeedback.length > 0 && (
                <div className="card" style={{ marginBottom: "18px" }}>
                    <h3 style={{ marginTop: 0, marginBottom: "12px", color: "#14211b" }}>
                        Customer Feedback & Replies ({ordersWithFeedback.length})
                    </h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {ordersWithFeedback.map((fbOrder) => (
                            <div key={fbOrder.id} className="owner-feedback-box" style={{ padding: "12px", borderRadius: "8px", border: "1px solid #d5e2db", background: "#f8fbf9" }}>
                                <p style={{ margin: "0 0 4px" }}>
                                    <strong>Order #{fbOrder.id} ({fbOrder.productName}) • Rating:</strong> {fbOrder.rating || 5} / 5
                                </p>
                                <p style={{ margin: "0 0 6px" }}>
                                    <strong>Customer Feedback:</strong> {fbOrder.customerFeedback}
                                </p>
                                {fbOrder.ownerReply && (
                                    <p style={{ margin: "0 0 8px", color: "#1b4332" }}>
                                        <strong>Your Reply:</strong> {fbOrder.ownerReply}
                                    </p>
                                )}
                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                    <input
                                        type="text"
                                        placeholder="Write a reply to customer..."
                                        value={replyDrafts[fbOrder.id] ?? fbOrder.ownerReply ?? ""}
                                        onChange={(e) =>
                                            setReplyDrafts((prev) => ({ ...prev, [fbOrder.id]: e.target.value }))
                                        }
                                        style={{ flex: 1, minWidth: "200px", marginBottom: 0 }}
                                    />
                                    <button
                                        type="button"
                                        className="btn-sm"
                                        style={{ width: "auto" }}
                                        disabled={replyingId === fbOrder.id}
                                        onClick={() => handleSendOwnerReply(fbOrder)}
                                    >
                                        {replyingId === fbOrder.id
                                            ? "Saving..."
                                            : fbOrder.ownerReply
                                                ? "Update Reply"
                                                : "Send Reply"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="card">
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "14px",
                    }}
                >
                    <h3 style={{ margin: 0, color: "#14211b" }}>Customer Orders</h3>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {["ALL", "PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"].map((st) => (
                            <button
                                key={st}
                                type="button"
                                className={statusFilter === st ? "btn-sm" : "btn-outline"}
                                style={{ padding: "6px 12px", fontSize: "12.5px" }}
                                onClick={() => setStatusFilter(st)}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                {feedback.text && <p className={`status-msg ${feedback.type}`}>{feedback.text}</p>}

                {filteredOrders.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872" }}>No orders found in this filter.</p>
                ) : (
                    <table className="saved-table">
                        <thead>
                        <tr>
                            <th>Customer</th>
                            <th>Product & Qty</th>
                            <th>Total (LKR)</th>
                            <th>Address</th>
                            <th>Status</th>
                        </tr>
                        </thead>
                        <tbody>
                        {filteredOrders.map((ord) => {
                            const totalAmt =
                                ord.totalAmount ??
                                ord.totalPrice ??
                                (Number(ord.unitPrice) || 0) * (Number(ord.quantity) || 1) +
                                (Number(ord.deliveryFee) || 0);
                            const currentStatus = (ord.status || "PENDING").toUpperCase();
                            return (
                                <tr key={ord.id}>
                                    <td>
                                        <strong>{ord.customerName}</strong>
                                        <div style={{ fontSize: "12px", color: "#5c6862" }}>
                                            {ord.customerPhone}
                                        </div>
                                    </td>
                                    <td>
                                        {ord.productName} <strong>× {ord.quantity || 1}</strong>
                                    </td>
                                    <td style={{ fontWeight: 700, color: "#14211b" }}>
                                        LKR {Number(totalAmt).toFixed(2)}
                                    </td>
                                    <td style={{ fontSize: "13px", color: "#49554f" }}>
                                        {ord.customerAddress || "—"}
                                    </td>
                                    <td>
                                        {isFinalStatus(currentStatus) ? (
                                            <span
                                                className={`pill ${
                                                    currentStatus === "DELIVERED"
                                                        ? "answered"
                                                        : "pending"
                                                }`}
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "4px",
                                                    background:
                                                        currentStatus === "CANCELLED"
                                                            ? "#fee2e2"
                                                            : undefined,
                                                    color:
                                                        currentStatus === "CANCELLED"
                                                            ? "#991b1b"
                                                            : undefined,
                                                    cursor: "not-allowed",
                                                }}
                                                title="Finalized order status cannot be changed"
                                            >
                                                    🔒 {currentStatus}
                                                </span>
                                        ) : (
                                            <select
                                                value={currentStatus}
                                                disabled={updatingId === ord.id}
                                                onChange={(e) =>
                                                    handleStatusChange(ord, e.target.value)
                                                }
                                                style={{
                                                    width: "auto",
                                                    marginBottom: 0,
                                                    padding: "6px 10px",
                                                }}
                                            >
                                                <option value="PENDING">PENDING</option>
                                                <option value="CONFIRMED">CONFIRMED</option>
                                                <option value="DELIVERED">DELIVERED</option>
                                                <option value="CANCELLED">CANCELLED</option>
                                            </select>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

function FinancialReportsSection({ user, savedPricing }) {
    const ownerEmail = safeGetEmail(user);
    const [orders, setOrders] = useState([]);
    const [period, setPeriod] = useState("ALL");
    const [loadingReport, setLoadingReport] = useState(false);

    useEffect(() => {
        if (!ownerEmail) return;
        setLoadingReport(true);
        fetch(`${ORDERS_API}/${encodeURIComponent(ownerEmail)}`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setOrders(data);
            })
            .catch(() => {})
            .finally(() => setLoadingReport(false));
    }, [ownerEmail]);

    const now = new Date();
    const filteredOrders = orders.filter((ord) => {
        if (period === "ALL" || !ord.createdAt) return true;
        const created = new Date(ord.createdAt);
        if (Number.isNaN(created.getTime())) return true;
        if (period === "THIS_MONTH") return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        if (period === "LAST_30") return (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24) <= 30;
        return true;
    });

    const unitCostMap = {};
    savedPricing.forEach((item) => {
        const key = (item.productName || item.name || "").trim().toLowerCase();
        if (key) unitCostMap[key] = Number(item.totalCost) || 0;
    });

    const getOrderTotal = (ord) => Number(ord.totalAmount ?? ord.totalPrice ?? (Number(ord.unitPrice) || 0) * (Number(ord.quantity) || 1) + (Number(ord.deliveryFee) || 0)) || 0;

    let realizedRevenue = 0, pipelineRevenue = 0, cancelledRevenue = 0, realizedCost = 0, deliveredOrdersCount = 0,
        activeOrdersCount = 0, cancelledOrdersCount = 0;
    const productStats = {};

    filteredOrders.forEach((ord) => {
        const status = (ord.status || "PENDING").toUpperCase();
        const total = getOrderTotal(ord);
        const qty = Number(ord.quantity) || 1;
        const pName = (ord.productName || "Unnamed Product").trim();
        const estUnitCost = unitCostMap[pName.toLowerCase()] || 0;

        if (!productStats[pName]) productStats[pName] = {
            productName: pName,
            unitsSold: 0,
            revenue: 0,
            estCost: 0,
            ordersCount: 0
        };

        if (status === "DELIVERED") {
            realizedRevenue += total;
            realizedCost += estUnitCost * qty;
            deliveredOrdersCount += 1;
            productStats[pName].unitsSold += qty;
            productStats[pName].revenue += total;
            productStats[pName].estCost += estUnitCost * qty;
            productStats[pName].ordersCount += 1;
        } else if (status === "CANCELLED") {
            cancelledRevenue += total;
            cancelledOrdersCount += 1;
        } else {
            pipelineRevenue += total;
            activeOrdersCount += 1;
        }
    });

    const netProfit = realizedRevenue - realizedCost;
    const netMarginPct = realizedRevenue > 0 ? ((netProfit / realizedRevenue) * 100).toFixed(1) : "0.0";
    const productRows = Object.values(productStats).filter((r) => r.ordersCount > 0).sort((a, b) => b.revenue - a.revenue);

    const handleExportCsv = () => {
        const csvLines = [
            "Product Name,Delivered Orders,Units Sold,Revenue (LKR),Est. Cost (LKR),Est. Net Profit (LKR)",
            ...productRows.map((row) => [`"${row.productName.replace(/"/g, '""')}"`, row.ordersCount, row.unitsSold, row.revenue.toFixed(2), row.estCost.toFixed(2), (row.revenue - row.estCost).toFixed(2)].join(",")),
        ];
        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `bloompath-financial-report-${period.toLowerCase()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div>
            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
                marginBottom: "16px"
            }}>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {[{ id: "ALL", label: "All Time" }, { id: "THIS_MONTH", label: "This Month" }, {
                        id: "LAST_30",
                        label: "Last 30 Days"
                    }].map((opt) => (
                        <button key={opt.id} type="button" className={period === opt.id ? "btn-sm" : "btn-outline"}
                                style={{ padding: "7px 14px", fontSize: "13px" }}
                                onClick={() => setPeriod(opt.id)}>{opt.label}</button>
                    ))}
                </div>
                <button type="button" className="btn-outline"
                        style={{ width: "auto", padding: "7px 14px", fontSize: "13px" }}
                        disabled={productRows.length === 0} onClick={handleExportCsv}>⬇ Export CSV Report
                </button>
            </div>

            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">Realized Revenue (Delivered)</div>
                    <div className="kpi-value"
                         style={{ color: "#1b4332" }}>LKR {realizedRevenue.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Est. Production Cost</div>
                    <div
                        className="kpi-value">LKR {realizedCost.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Est. Net Profit ({netMarginPct}%)</div>
                    <div className="kpi-value"
                         style={{ color: netProfit >= 0 ? "#1b4332" : "#b91c1c" }}>LKR {netProfit.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Pending / Confirmed Value</div>
                    <div
                        className="kpi-value">LKR {pipelineRevenue.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</div>
                </div>
            </div>

            <div className="two-col-grid">
                <div className="card">
                    <h3 style={{ color: "#14211b", marginBottom: "12px" }}>Order Fulfillment Summary</h3>
                    <div className="breakdown-row"><span>Delivered Orders ({deliveredOrdersCount})</span><strong
                        style={{ color: "#1b4332" }}>LKR {realizedRevenue.toFixed(2)}</strong></div>
                    <div className="breakdown-row">
                        <span>Pending & Confirmed ({activeOrdersCount})</span><strong>LKR {pipelineRevenue.toFixed(2)}</strong>
                    </div>
                    <div className="breakdown-row"><span>Cancelled Orders ({cancelledOrdersCount})</span><strong
                        style={{ color: "#991b1b" }}>LKR {cancelledRevenue.toFixed(2)}</strong></div>
                </div>

                <div className="card">
                    <h3 style={{ color: "#14211b", marginBottom: "12px" }}>Profitability Snapshot</h3>
                    <p style={{ fontSize: "13.5px", color: "#55625b", marginBottom: "12px" }}>Unit production costs
                        are matched automatically from your <strong>Smart Pricing Calculator</strong> catalog.</p>
                    <div className="breakdown-row">
                        <span>Gross Delivered Sales</span><strong>LKR {realizedRevenue.toFixed(2)}</strong></div>
                    <div className="breakdown-row"><span>Matched Unit Costs</span><strong>−
                        LKR {realizedCost.toFixed(2)}</strong></div>
                    <div className="breakdown-row"><span>Estimated Net Profit</span><strong
                        style={{ color: "#1b4332" }}>LKR {netProfit.toFixed(2)}</strong></div>
                </div>
            </div>

            <div className="card">
                <h3 style={{ color: "#14211b", marginBottom: "6px" }}>Product Sales & Profit Breakdown</h3>
                <p style={{ fontSize: "13px", color: "#5c6862" }}>Based on orders marked
                    as <strong>DELIVERED</strong> in Order Management.</p>
                {loadingReport ? (
                    <p style={{ fontSize: "14px", color: "#6c7872", marginTop: "12px" }}>Loading financial data...</p>
                ) : productRows.length === 0 ? (
                    <p style={{ fontSize: "14px", color: "#6c7872", marginTop: "12px" }}>No delivered orders in this
                        period yet. Mark orders as <strong>DELIVERED</strong> in Order Management to see profit
                        analytics here.</p>
                ) : (
                    <table className="saved-table">
                        <thead>
                        <tr>
                            <th>Product</th>
                            <th>Orders</th>
                            <th>Units Sold</th>
                            <th>Revenue</th>
                            <th>Est. Cost</th>
                            <th>Est. Net Profit</th>
                        </tr>
                        </thead>
                        <tbody>
                        {productRows.map((row) => {
                            const rowProfit = row.revenue - row.estCost;
                            return (
                                <tr key={row.productName}>
                                    <td><strong>{row.productName}</strong></td>
                                    <td>{row.ordersCount}</td>
                                    <td>{row.unitsSold}</td>
                                    <td>LKR {row.revenue.toFixed(2)}</td>
                                    <td>LKR {row.estCost.toFixed(2)}</td>
                                    <td style={{
                                        fontWeight: 700,
                                        color: rowProfit >= 0 ? "#1b4332" : "#b91c1c"
                                    }}>LKR {rowProfit.toFixed(2)}</td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

function AdminQuestionsDashboard({ questions, setQuestions, user, onLogout }) {
    const [draftAnswers, setDraftAnswers] = useState({});
    const [filter, setFilter] = useState("ALL");

    const handleSendResponse = (id) => {
        const replyText = (draftAnswers[id] || "").trim();
        if (!replyText) return;
        const updated = questions.map((q) =>
            q.id === id
                ? { ...q, answer: replyText, status: "Answered", answeredBy: user.name }
                : q
        );
        setQuestions(updated);
        localStorage.setItem("bloompathQuestions", JSON.stringify(updated));
    };

    const visibleQuestions = questions.filter((q) =>
        filter === "PENDING"
            ? q.status !== "Answered"
            : filter === "ANSWERED"
                ? q.status === "Answered"
                : true
    );
    const pendingCount = questions.filter((q) => q.status !== "Answered").length;

    return (
        <div className="owner-shell">
            <aside className="sidebar admin-theme">
                <div>
                    <div className="sidebar-brand">BloomPath Admin</div>
                    <div className="sidebar-sub">Question & Response Desk</div>
                    <nav className="nav-list">
                        <button
                            type="button"
                            className="nav-item active"
                            onClick={() => setFilter("ALL")}
                        >
                            Questions & Responses ({questions.length})
                        </button>
                    </nav>
                </div>
                <div>
                    <p style={{ fontSize: "12.5px", color: "#adc5e6" }}>
                        Admin: <strong>{user.name}</strong>
                    </p>
                    <button type="button" className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
            </aside>

            <main className="main-area">
                <div className="page-header">
                    <div>
                        <h1>Admin Response Dashboard</h1>
                        <p>Review questions submitted on BloomPath and send official responses.</p>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            type="button"
                            className={filter === "ALL" ? "btn-sm" : "btn-outline"}
                            onClick={() => setFilter("ALL")}
                        >
                            All ({questions.length})
                        </button>
                        <button
                            type="button"
                            className={filter === "PENDING" ? "btn-sm" : "btn-outline"}
                            onClick={() => setFilter("PENDING")}
                        >
                            Pending ({pendingCount})
                        </button>
                        <button
                            type="button"
                            className={filter === "ANSWERED" ? "btn-sm" : "btn-outline"}
                            onClick={() => setFilter("ANSWERED")}
                        >
                            Answered ({questions.length - pendingCount})
                        </button>
                    </div>
                </div>

                <div className="kpi-grid">
                    <div className="kpi-card">
                        <div className="kpi-label">Total Questions</div>
                        <div className="kpi-value">{questions.length}</div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-label">Pending Responses</div>
                        <div className="kpi-value">{pendingCount}</div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-label">Answered</div>
                        <div className="kpi-value">{questions.length - pendingCount}</div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {visibleQuestions.map((item) => {
                        const currentDraft =
                            draftAnswers[item.id] !== undefined
                                ? draftAnswers[item.id]
                                : item.answer || "";
                        return (
                            <div key={item.id} className="card">
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        gap: "10px",
                                        marginBottom: "8px",
                                    }}
                                >
                                    <span style={{ fontSize: "12.5px", color: "#5c6862" }}>
                                        From: <strong>{item.askerName || "Visitor"}</strong> (
                                        {item.askerEmail || "no-email"})
                                    </span>
                                    <span
                                        className={`pill ${
                                            item.status === "Answered" ? "answered" : "pending"
                                        }`}
                                    >
                                        {item.status || "Pending"}
                                    </span>
                                </div>
                                <h3 style={{ fontSize: "16px", marginBottom: "10px" }}>
                                    {item.question}
                                </h3>
                                <label className="form-label">Admin Response</label>
                                <textarea
                                    placeholder="Write your response to this question..."
                                    value={currentDraft}
                                    onChange={(e) =>
                                        setDraftAnswers((prev) => ({
                                            ...prev,
                                            [item.id]: e.target.value,
                                        }))
                                    }
                                />
                                <button
                                    type="button"
                                    className="btn-sm"
                                    onClick={() => handleSendResponse(item.id)}
                                >
                                    Send Response
                                </button>
                            </div>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}

export default function App() {
    const [lang, setLang] = useState("en");
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem("bloompathUser");
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });
    const [publicView, setPublicView] = useState("landing");
    const [openFaqId, setOpenFaqId] = useState(1);
    const [publicStores, setPublicStores] = useState([]);
    const [selectedPublicStore, setSelectedPublicStore] = useState(null);
    const [pendingOrderStore, setPendingOrderStore] = useState(null);

    const [questions, setQuestions] = useState(() => {
        const saved = localStorage.getItem("bloompathQuestions");
        return saved ? JSON.parse(saved) : DEFAULT_QUESTIONS;
    });

    const [askerName, setAskerName] = useState("");
    const [askerEmail, setAskerEmail] = useState("");
    const [newQuestion, setNewQuestion] = useState("");
    const [qFeedback, setQFeedback] = useState("");

    const [activeSection, setActiveSection] = useState("overview");
    const [inspectedStore, setInspectedStore] = useState(null);
    const [ownerUnreadCount, setOwnerUnreadCount] = useState(0);
    const [savedPricing, setSavedPricing] = useState([]);
    const [storeProfile, setStoreProfile] = useState(null);

    const [tab, setTab] = useState("register");
    const [step, setStep] = useState("form");
    const [regRole, setRegRole] = useState("OWNER");
    const [hideRoleSelect, setHideRoleSelect] = useState(false);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ text: "", type: "" });

    const [regName, setRegName] = useState("");
    const [regEmail, setRegEmail] = useState("");
    const [regPassword, setRegPassword] = useState("");
    const [regConfirm, setRegConfirm] = useState("");
    const [otp, setOtp] = useState("");
    const [savedEmails, setSavedEmails] = useState(() => {
        const stored = localStorage.getItem("bloompathSavedEmails");
        return stored ? JSON.parse(stored) : [];
    });

    const [loginEmail, setLoginEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [showRegPw, setShowRegPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [showLoginPw, setShowLoginPw] = useState(false);

    const hasLength = regPassword.length >= 8;
    const hasLetter = /[A-Za-z]/.test(regPassword);
    const hasNumber = /\d/.test(regPassword);

    useEffect(() => {
        const email = safeGetEmail(user);
        const updateOwnerBadge = () => {
            if (!email || user?.role !== "OWNER") {
                setOwnerUnreadCount(0);
                return;
            }
            setOwnerUnreadCount(safeReadArray("bloompathCustomerNotifications").filter((n) => safeGetEmail({ email: n.customerEmail }) === email && !n.read).length);
        };
        updateOwnerBadge();
        window.addEventListener("storage", updateOwnerBadge);
        window.addEventListener("bloompath-notifications-updated", updateOwnerBadge);
        return () => {
            window.removeEventListener("storage", updateOwnerBadge);
            window.removeEventListener("bloompath-notifications-updated", updateOwnerBadge);
        };
    }, [user]);

    useEffect(() => {
        const email = safeGetEmail(user);
        if (!email || user?.role === "ADMIN" || user?.role === "CUSTOMER") return;
        fetch(`${PRICING_API}/${encodeURIComponent(email)}`).then((res) => (res.ok ? res.json() : [])).then((data) => {
            if (Array.isArray(data)) setSavedPricing(data);
        }).catch(() => {});
        fetch(`${STORE_API}/${encodeURIComponent(email)}`).then((res) => (res.ok ? res.json() : null)).then((data) => {
            if (data && data.storeName) setStoreProfile(data);
        }).catch(() => {});
    }, [user]);

    useEffect(() => {
        fetch(`${STORE_API}/public`).then((res) => (res.ok ? res.json() : [])).then((data) => {
            if (Array.isArray(data)) setPublicStores(data);
        }).catch(() => {});
    }, [publicView, storeProfile]);

    const rememberEmail = (emailStr) => {
        const clean = emailStr.trim().toLowerCase();
        if (!clean) return;
        setSavedEmails((prev) => {
            const next = [clean, ...prev.filter((e) => e !== clean)].slice(0, 8);
            localStorage.setItem("bloompathSavedEmails", JSON.stringify(next));
            return next;
        });
    };

    const openAuth = (selectedTab, prefEmail = "", fixedCustomerRole = false) => {
        setTab(selectedTab);
        setStep("form");
        setRegRole(fixedCustomerRole ? "CUSTOMER" : "OWNER");
        setHideRoleSelect(Boolean(fixedCustomerRole));
        if (prefEmail) {
            if (selectedTab === "register") setRegEmail(prefEmail);
            else setLoginEmail(prefEmail);
        }
        setStatus({ text: "", type: "" });
        setPublicView("auth");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleQuickEmailSubmit = (e) => {
        e.preventDefault();
        openAuth("register", regEmail, false);
    };

    const handleSubmitQuestion = (e) => {
        e.preventDefault();
        if (!newQuestion.trim()) return;
        const entry = {
            id: Date.now(),
            askerName: askerName.trim() || "Business Visitor",
            askerEmail: askerEmail.trim() || "not provided",
            question: newQuestion.trim(),
            answer: t.pendingReply,
            status: "Pending",
        };
        const updated = [entry, ...questions];
        setQuestions(updated);
        localStorage.setItem("bloompathQuestions", JSON.stringify(updated));
        setOpenFaqId(entry.id);
        setNewQuestion("");
        setQFeedback(t.questionSentMsg);
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setStatus({ text: "", type: "" });
        if (!hasLength || !hasLetter || !hasNumber) {
            setStatus({ text: "Password must be at least 8 characters with a letter and a number.", type: "error" });
            return;
        }
        if (regPassword !== regConfirm) {
            setStatus({ text: "Passwords do not match!", type: "error" });
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/send-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: regName.trim(),
                    email: regEmail.trim(),
                    password: regPassword,
                    role: regRole === "ADMIN" ? "ADMIN" : "OWNER"
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setStep("otp");
                setStatus({ text: "Verification code sent! Check your email inbox.", type: "success" });
            } else {
                setStatus({ text: data.message || "Failed to send verification code.", type: "error" });
            }
        } catch {
            setStatus({ text: "Cannot connect to server. Make sure Spring Boot is running.", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setStatus({ text: "", type: "" });
        setLoading(true);
        try {
            const cleanEmail = regEmail.trim().toLowerCase();
            const savedPw = regPassword;
            const res = await fetch(`${API_URL}/verify-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: regEmail.trim(), otp: otp.trim() }),
            });
            const data = await res.json();
            if (res.ok) {
                rememberEmail(regEmail);
                if (regRole === "CUSTOMER" || hideRoleSelect) {
                    const custList = JSON.parse(localStorage.getItem("bloompathCustomerEmails") || "[]");
                    if (!custList.includes(cleanEmail)) localStorage.setItem("bloompathCustomerEmails", JSON.stringify([cleanEmail, ...custList]));
                }
                setLoginEmail(regEmail.trim());
                setLoginPassword(savedPw);
                setRegName("");
                setRegEmail("");
                setRegPassword("");
                setRegConfirm("");
                setOtp("");
                setStep("form");
                setHideRoleSelect(false);
                setTab("login");
                setStatus({
                    text: "Email verified & registration successful! Click Login to continue.",
                    type: "success"
                });
            } else {
                setStatus({ text: data.message || "Invalid verification code!", type: "error" });
            }
        } catch {
            setStatus({ text: "Verification failed. Please try again.", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setStatus({ text: "", type: "" });
        setLoading(true);
        try {
            const cleanEmail = loginEmail.trim().toLowerCase();
            const res = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
            });
            const data = await res.json();
            if (res.ok) {
                rememberEmail(loginEmail);
                const custList = JSON.parse(localStorage.getItem("bloompathCustomerEmails") || "[]");
                const isCustomerAccount = data.role === "CUSTOMER" || custList.includes(cleanEmail) || Boolean(pendingOrderStore);
                const normalizedUser = { ...data, role: isCustomerAccount ? "CUSTOMER" : data.role };
                localStorage.setItem("bloompathUser", JSON.stringify(normalizedUser));
                setUser(normalizedUser);
                setHideRoleSelect(false);
                setStatus({ text: "", type: "" });
                setActiveSection("overview");
                setPublicView("landing");
                if (pendingOrderStore) {
                    setSelectedPublicStore(pendingOrderStore);
                    setPublicView("storefront");
                    setPendingOrderStore(null);
                }
            } else {
                setStatus({ text: data.message || "Invalid email or password.", type: "error" });
            }
        } catch {
            setStatus({ text: "Cannot connect to server.", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("bloompathUser");
        setUser(null);
        setSavedPricing([]);
        setStoreProfile(null);
        setSelectedPublicStore(null);
        setPendingOrderStore(null);
        setHideRoleSelect(false);
        setActiveSection("overview");
        setLoginEmail("");
        setLoginPassword("");
        setPublicView("landing");
        setStatus({ text: "", type: "" });
    };

    if (user && user.role === "ADMIN") {
        return <AdminQuestionsDashboard questions={questions} setQuestions={setQuestions} user={user}
                                        onLogout={handleLogout}/>;
    }

    if (user && user.role === "OWNER" && !pendingOrderStore && publicView !== "storefront") {
        const inStoreCount = savedPricing.filter((i) => i.inStore).length;

        return (
            <div className="owner-shell">
                <aside className="sidebar">
                    <div>
                        <div className="sidebar-brand">BloomPath</div>
                        <div className="sidebar-sub">{t.brandSub}</div>
                        <nav className="nav-list">
                            {[
                                { id: "overview", label: t.navOverview },
                                { id: "pricing", label: t.navPricing },
                                { id: "store", label: t.navStore },
                                { id: "orders", label: t.navOrders },
                                { id: "reports", label: t.navReports },
                            ].map((nav) => (
                                <button key={nav.id} type="button"
                                        className={`nav-item ${activeSection === nav.id ? "active" : ""}`}
                                        onClick={() => setActiveSection(nav.id)}>
                                    {nav.label}
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div>
                        <p style={{ fontSize: "12.5px", color: "#b7e4c7" }}>Signed in as <strong>{user.name}</strong>
                        </p>
                        <button type="button" className="btn-outline"
                                style={{ marginBottom: "8px", background: "#ffffff" }}
                                onClick={() => setLang((prev) => (prev === "en" ? "si" : "en"))}>
                            {t.switchLangLabel}
                        </button>
                        <button type="button" className="logout-btn" onClick={handleLogout}>{t.logout}</button>
                    </div>
                </aside>

                <main className="main-area">
                    <div style={{
                        position: "sticky",
                        top: 0,
                        zIndex: 50,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                        padding: "10px 16px",
                        marginBottom: "18px",
                        borderRadius: "12px",
                        background: "#ffffff",
                        border: "1px solid #d5e2db",
                        boxShadow: "0 4px 12px rgba(20, 33, 27, 0.06)"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "13px", fontWeight: 700, color: "#14211b" }}>
                                📌 {lang === "si" ? "ඉක්මන් ප්‍රවේශය:" : "Quick Access:"}
                            </span>
                            <button type="button" className={activeSection === "explore" ? "btn-sm" : "btn-outline"}
                                    style={{ width: "auto", padding: "6px 14px", fontSize: "13px" }} onClick={() => {
                                setInspectedStore(null);
                                setActiveSection("explore");
                            }}>
                                🏪 {t.navExploreStores} ({publicStores.length})
                            </button>
                            <button type="button"
                                    className={activeSection === "purchases" ? "btn-sm" : "btn-outline"}
                                    style={{
                                        width: "auto",
                                        padding: "6px 14px",
                                        fontSize: "13px",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px"
                                    }} onClick={() => setActiveSection("purchases")}>
                                🛍️ {t.navMyPurchases}
                                {ownerUnreadCount > 0 && (
                                    <span style={{
                                        padding: "1px 7px",
                                        borderRadius: "999px",
                                        background: "#d95d1e",
                                        color: "#ffffff",
                                        fontSize: "11px",
                                        fontWeight: 700
                                    }}>
                                        🔔 {ownerUnreadCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {activeSection !== "overview" && (
                            <button type="button" className="btn-outline"
                                    style={{ width: "auto", padding: "5px 12px", fontSize: "12.5px" }}
                                    onClick={() => {
                                        setInspectedStore(null);
                                        setActiveSection("overview");
                                    }}>
                                ← {t.navOverview}
                            </button>
                        )}
                    </div>

                    {activeSection === "overview" && (
                        <div>
                            <div className="page-header">
                                <div>
                                    <h1>{t.overviewTitle}</h1>
                                    <p>Welcome back, {user.name} — build and grow your women-led business.</p>
                                </div>
                            </div>
                            <div className="kpi-grid">
                                <div className="kpi-card">
                                    <div className="kpi-label">{t.pricedProducts}</div>
                                    <div className="kpi-value">{savedPricing.length} Items</div>
                                </div>
                                <div className="kpi-card">
                                    <div className="kpi-label">{t.storeProducts}</div>
                                    <div className="kpi-value">{inStoreCount} Items</div>
                                </div>
                                <div className="kpi-card">
                                    <div className="kpi-label">{t.storeStatus}</div>
                                    <div
                                        className="kpi-value">{storeProfile?.published ? t.published : t.readyToSetup}</div>
                                </div>
                                <div className="kpi-card">
                                    <div className="kpi-label">{t.accountStatus}</div>
                                    <div className="kpi-value">{t.verifiedOwner}</div>
                                </div>
                            </div>
                            <div className="card">
                                <h3 style={{ color: "#14211b", marginBottom: "8px" }}>Quick Start Your Business
                                    Setup</h3>
                                <p style={{ fontSize: "14px", color: "#55625b", marginBottom: "14px" }}>
                                    Calculate prices in Smart Pricing Calculator, click <strong>+ Add to
                                    Store</strong>,
                                    and set up your store banner and details.
                                </p>
                                <button type="button" style={{ width: "auto", padding: "10px 18px" }}
                                        onClick={() => setActiveSection("pricing")}>{t.navPricing}</button>
                            </div>
                        </div>
                    )}

                    {activeSection === "pricing" && (
                        <div>
                            <div className="page-header">
                                <div><h1>{t.navPricing}</h1><p>Calculate true unit cost, fair profit margin, and add
                                    items to your store.</p></div>
                            </div>
                            <SmartPricingCalculator user={user} savedItems={savedPricing}
                                                    setSavedItems={setSavedPricing}
                                                    onGoToStore={() => setActiveSection("store")}/>
                        </div>
                    )}

                    {activeSection === "store" && (
                        <div>
                            <div className="page-header">
                                <div><h1>{t.navStore}</h1><p>Set up your storefront identity, banner image, and
                                    store
                                    catalog.</p></div>
                            </div>
                            <OnlineStoreBuilder user={user} savedPricing={savedPricing}
                                                setSavedItems={setSavedPricing}
                                                storeProfile={storeProfile} setStoreProfile={setStoreProfile}/>
                        </div>
                    )}

                    {activeSection === "orders" && (
                        <div>
                            <div className="page-header">
                                <div><h1>{t.navOrders}</h1><p>View incoming customer orders and update delivery
                                    statuses.</p></div>
                            </div>
                            <OrderManagementSection user={user} storeProfile={storeProfile}/>
                        </div>
                    )}

                    {activeSection === "reports" && (
                        <div>
                            <div className="page-header">
                                <div><h1>{t.navReports}</h1><p>Track realized revenue, production costs, and net
                                    profit
                                    summaries.</p></div>
                            </div>
                            <FinancialReportsSection user={user} savedPricing={savedPricing}/>
                        </div>
                    )}

                    {activeSection === "explore" && (
                        <div>
                            <div className="page-header">
                                <div>
                                    <h1>{t.navExploreStores}</h1>
                                    <p>{lang === "si" ? "අනෙක් ව්‍යවසායිකා වෙළඳසැල් බලන්න සහ අවශ්‍ය භාණ්ඩ ඇණවුම් කරන්න." : "Browse other women-led stores on BloomPath and place orders."}</p>
                                </div>
                            </div>

                            {inspectedStore ? (
                                <div>
                                    <button type="button" className="btn-outline"
                                            style={{ marginBottom: "14px", width: "auto" }}
                                            onClick={() => setInspectedStore(null)}>{t.backToExploreStores}</button>
                                    <PublicStorefrontView store={inspectedStore} user={user} lang={lang}/>
                                </div>
                            ) : publicStores.length === 0 ? (
                                <div className="card"><p
                                    style={{ fontSize: "14px", color: "#6c7872", margin: 0 }}>{t.noStores}</p></div>
                            ) : (
                                <div className="feature-grid">
                                    {publicStores.map((st) => {
                                        const isOwnStore = safeGetEmail({ email: st.ownerEmail }) === safeGetEmail(user);
                                        const feeVal = Math.max(Number(st.deliveryFee) || 0, 0);
                                        return (
                                            <div key={st.id} className="feature-tile" style={{
                                                cursor: "pointer",
                                                border: isOwnStore ? "2px solid #1b4332" : undefined
                                            }} onClick={() => setInspectedStore(st)}>
                                                {st.bannerUrl && <img src={st.bannerUrl} alt={st.storeName} style={{
                                                    width: "100%",
                                                    height: "130px",
                                                    objectFit: "cover",
                                                    borderRadius: "8px",
                                                    marginBottom: "10px"
                                                }}/>}
                                                <div style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    gap: "6px",
                                                    flexWrap: "wrap"
                                                }}>
                                                    <span className="feature-badge">{st.category || "Store"}</span>
                                                    {isOwnStore && <span className="pill answered"
                                                                         style={{ fontSize: "11px" }}>{t.myStoreBadge}</span>}
                                                </div>
                                                <h3 style={{ marginTop: "8px" }}>{st.storeName}</h3>
                                                <p>{st.tagline || st.description || (lang === "si" ? "වෙළඳසැලේ භාණ්ඩ බලන්න" : "Visit store catalog")}</p>
                                                <div style={{ fontSize: "12px", color: "#5c6862", marginTop: "8px" }}>
                                                    {st.city && <span>📍 {st.city} • </span>}
                                                    <span>🚚 {feeVal > 0 ? `LKR ${feeVal.toFixed(2)}` : lang === "si" ? "නොමිලේ" : "Free"}</span>
                                                </div>
                                                <button type="button" className="btn-sm" style={{ marginTop: "10px" }}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setInspectedStore(st);
                                                        }}>
                                                    {t.viewStoreCatalog}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {activeSection === "purchases" && (
                        <div>
                            <div className="page-header">
                                <div>
                                    <h1>{t.navMyPurchases}</h1>
                                    <p>{lang === "si" ? "ඔබ අනෙක් වෙළඳසැල් වලින් ලබා දුන් ඇණවුම් සහ රිසිට්පත් (Receipts) මෙහි බලන්න." : "Track orders you placed at other BloomPath stores and view confirmation receipts."}</p>
                                </div>
                            </div>
                            <CustomerProfileView user={user} setUser={setUser}
                                                 onBack={() => setActiveSection("explore")}/>
                        </div>
                    )}

                    <OwnerAskAdminBox user={user} questions={questions} setQuestions={setQuestions} t={t}/>
                </main>
            </div>
        );
    }

    return (
        <div className="page-shell">
            <header className="top-nav">
                <div className="brand-logo" style={{ cursor: "pointer" }} onClick={() => {
                    setPendingOrderStore(null);
                    setPublicView("landing");
                }}>BloomPath
                </div>

                <div className="nav-actions">
                    <div style={{
                        display: "inline-flex",
                        gap: "4px",
                        marginRight: "8px",
                        padding: "3px",
                        background: "#eef4f0",
                        borderRadius: "8px",
                        border: "1px solid #d5e2db"
                    }}>
                        <button type="button" className={lang === "en" ? "btn-sm" : "btn-outline"}
                                style={{ width: "auto", padding: "5px 10px", fontSize: "12px", border: "none" }}
                                onClick={() => setLang("en")}>English
                        </button>
                        <button type="button" className={lang === "si" ? "btn-sm" : "btn-outline"}
                                style={{ width: "auto", padding: "5px 10px", fontSize: "12px", border: "none" }}
                                onClick={() => setLang("si")}>සිංහල
                        </button>
                    </div>

                    {publicView !== "landing" && (
                        <button type="button" className="btn-outline" onClick={() => {
                            setPendingOrderStore(null);
                            setPublicView("landing");
                        }}>{t.backToHome}</button>
                    )}

                    {user ? (
                        <>
                            {user.role === "CUSTOMER" &&
                                <CustomerProfileIcon user={user}
                                                     onClick={() => setPublicView("customer-profile")}/>}
                            {user.role === "OWNER" && <button type="button" className="btn-outline" onClick={() => {
                                setPendingOrderStore(null);
                                setPublicView("landing");
                            }}>{t.myDashboard}</button>}
                            <button type="button" className="btn-sm" onClick={handleLogout}>{t.logout}</button>
                        </>
                    ) : (
                        <>
                            <button type="button" className="btn-outline"
                                    onClick={() => openAuth("login", "", false)}>{t.login}</button>
                            <button type="button" className="btn-sm"
                                    onClick={() => openAuth("register", "", false)}>{t.register}</button>
                        </>
                    )}
                </div>
            </header>

            {publicView === "customer-profile" && user ? (
                <CustomerProfileView user={user} setUser={setUser} onBack={() => setPublicView("landing")}/>
            ) : publicView === "storefront" && selectedPublicStore ? (
                <PublicStorefrontView
                    store={selectedPublicStore}
                    user={user}
                    lang={lang}
                    onRequireCustomerRegister={(st) => {
                        setPendingOrderStore(st);
                        setStatus({ text: "Create your customer account to place an order.", type: "error" });
                        openAuth("register", "", true);
                    }}
                    onBack={() => {
                        setPendingOrderStore(null);
                        setPublicView("landing");
                    }}
                />
            ) : publicView === "landing" ? (
                <>
                    <section className="hero-section">
                        <div className="hero-banner">
                            <HeroSlideshowCard
                                lang={lang}
                                regEmail={regEmail}
                                setRegEmail={setRegEmail}
                                onStartRegister={handleQuickEmailSubmit}
                                onJumpToGuide={() => document.getElementById("business-guideline-section")?.scrollIntoView({ behavior: "smooth" })}
                                onJumpToStores={() => document.getElementById("public-stores-section")?.scrollIntoView({ behavior: "smooth" })}
                            />
                        </div>
                    </section>

                    <section id="public-stores-section" className="section-wrap">
                        <div className="faq-header">
                            <h2>{t.storesTitle}</h2>
                            <span style={{ fontSize: "13px", color: "#5c6862" }}>{t.storesHint}</span>
                        </div>

                        {publicStores.length === 0 ? (
                            <p style={{ fontSize: "14px", color: "#6c7872" }}>{t.noStores}</p>
                        ) : (
                            <div className="feature-grid">
                                {publicStores.map((st) => (
                                    <div key={st.id} className="feature-tile" style={{ cursor: "pointer" }}
                                         onClick={() => {
                                             setSelectedPublicStore(st);
                                             setPublicView("storefront");
                                         }}>
                                        {st.bannerUrl && <img src={st.bannerUrl} alt={st.storeName} style={{
                                            width: "100%",
                                            height: "130px",
                                            objectFit: "cover",
                                            borderRadius: "8px",
                                            marginBottom: "10px"
                                        }}/>}
                                        <span className="feature-badge">{st.category || "Store"}</span>
                                        <h3>{st.storeName}</h3>
                                        <p>{st.tagline || st.description || "Visit store catalog"}</p>
                                        <button type="button" className="btn-sm"
                                                style={{ marginTop: "10px" }}>{t.visitStore}</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <BusinessGuidelineSection lang={lang}/>

                    <section id="questions-section" className="section-wrap">
                        <div className="faq-header">
                            <h2>{t.faqTitle}</h2>
                            <span style={{ fontSize: "13px", color: "#5c6862" }}>{t.faqHint}</span>
                        </div>

                        <div className="faq-list">
                            {questions.map((item) => {
                                const isOpen = openFaqId === item.id;
                                return (
                                    <div key={item.id} className="faq-item">
                                        <button type="button" className="faq-trigger"
                                                onClick={() => setOpenFaqId(isOpen ? null : item.id)}>
                                            <span>{item.question}</span>
                                            <span className="faq-plus">{isOpen ? "−" : "+"}</span>
                                        </button>
                                        {isOpen && (
                                            <div className="faq-body">
                                                <p>{item.answer}</p>
                                                <div className="faq-meta">Status: {item.status || "Answered"}</div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="card" style={{ marginTop: "18px" }}>
                            <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>{t.askTitle}</h3>
                            <p style={{ fontSize: "13px", color: "#5c6862", marginBottom: "12px" }}>{t.askSub}</p>

                            <form onSubmit={handleSubmitQuestion}>
                                <div className="input-row">
                                    <input type="text" placeholder={t.yourNamePlaceholder} value={askerName}
                                           onChange={(e) => setAskerName(e.target.value)}/>
                                    <input type="email" placeholder={t.yourEmailPlaceholder} value={askerEmail}
                                           onChange={(e) => setAskerEmail(e.target.value)}/>
                                </div>
                                <textarea placeholder={t.questionPlaceholder} value={newQuestion}
                                          onChange={(e) => setNewQuestion(e.target.value)} required/>
                                <button type="submit" className="btn-sm">{t.submitQuestion}</button>
                            </form>

                            {qFeedback &&
                                <p className="status-msg success" style={{ textAlign: "left" }}>{qFeedback}</p>}
                        </div>
                    </section>
                </>
            ) : (
                <div className="auth-wrapper">
                    <div className="auth-container">
                        <h1 className="brand-title">BloomPath</h1>
                        <p className="subtitle">{t.brandSub}</p>

                        <div className="card">
                            <div className="tabs">
                                <button type="button" className={`tab-btn ${tab === "register" ? "active" : ""}`}
                                        onClick={() => {
                                            setTab("register");
                                            setStep("form");
                                            setStatus({ text: "", type: "" });
                                        }}>{t.register}</button>
                                <button type="button" className={`tab-btn ${tab === "login" ? "active" : ""}`}
                                        onClick={() => {
                                            setTab("login");
                                            setStatus({ text: "", type: "" });
                                        }}>{t.login}</button>
                            </div>

                            {tab === "register" && step === "form" && (
                                <form onSubmit={handleSendOtp}>
                                    <input type="text" placeholder="Full Name" value={regName}
                                           onChange={(e) => setRegName(e.target.value)} required/>
                                    <input type="email" placeholder="Email Address" value={regEmail}
                                           onChange={(e) => setRegEmail(e.target.value)} required/>

                                    {!hideRoleSelect && (
                                        <>
                                            <label className="form-label">Account Role</label>
                                            <select value={regRole} onChange={(e) => setRegRole(e.target.value)}>
                                                <option value="OWNER">Business Owner</option>
                                                <option value="ADMIN">Admin (Response Dashboard)</option>
                                            </select>
                                        </>
                                    )}

                                    <div className="password-box">
                                        <input type={showRegPw ? "text" : "password"}
                                               placeholder="Password (min 8 chars, letter & number)"
                                               value={regPassword}
                                               onChange={(e) => setRegPassword(e.target.value)} required/>
                                        <button type="button"
                                                className={`toggle-pw-btn ${showRegPw ? "active" : ""}`}
                                                onClick={() => setShowRegPw(!showRegPw)}
                                                title={showRegPw ? "Hide password" : "Show password"}><EyeIcon/>
                                        </button>
                                    </div>

                                    <div className="password-box">
                                        <input type={showConfirmPw ? "text" : "password"}
                                               placeholder="Confirm Password"
                                               value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)}
                                               required/>
                                        <button type="button"
                                                className={`toggle-pw-btn ${showConfirmPw ? "active" : ""}`}
                                                onClick={() => setShowConfirmPw(!showConfirmPw)}
                                                title={showConfirmPw ? "Hide password" : "Show password"}><EyeIcon/>
                                        </button>
                                    </div>

                                    <ul className="password-rules">
                                        <li className={hasLength ? "valid" : ""}>{hasLength ? "✓" : "•"} At least 8
                                            characters
                                        </li>
                                        <li className={hasLetter ? "valid" : ""}>{hasLetter ? "✓" : "•"} Contains at
                                            least one letter (A-Z)
                                        </li>
                                        <li className={hasNumber ? "valid" : ""}>{hasNumber ? "✓" : "•"} Contains at
                                            least one number (0-9)
                                        </li>
                                    </ul>

                                    <button type="submit"
                                            disabled={loading}>{loading ? "Sending code..." : "Send Verification Code"}</button>
                                </form>
                            )}

                            {tab === "register" && step === "otp" && (
                                <form onSubmit={handleVerifyOtp}>
                                    <p className="otp-info">We sent a 6-digit verification code
                                        to <strong>{regEmail}</strong></p>
                                    <input type="text" placeholder="Enter 6-digit code" maxLength={6} value={otp}
                                           onChange={(e) => setOtp(e.target.value)} required/>
                                    <button type="submit"
                                            disabled={loading}>{loading ? "Verifying..." : "Verify & Complete Registration"}</button>
                                    <button type="button" className="secondary-btn" onClick={() => {
                                        setStep("form");
                                        setStatus({ text: "", type: "" });
                                    }}>Change Email / Resend
                                    </button>
                                </form>
                            )}

                            {tab === "login" && (
                                <form onSubmit={handleLogin} autoComplete="on">
                                    <input type="email" name="email" autoComplete="username email"
                                           list="saved-bloompath-emails" placeholder="Email Address"
                                           value={loginEmail}
                                           onChange={(e) => setLoginEmail(e.target.value)} required/>
                                    <datalist id="saved-bloompath-emails">
                                        {savedEmails.map((em) => <option key={em} value={em}/>)}
                                    </datalist>

                                    <div className="password-box">
                                        <input type={showLoginPw ? "text" : "password"} name="password"
                                               autoComplete="current-password" placeholder="Password"
                                               value={loginPassword}
                                               onChange={(e) => setLoginPassword(e.target.value)}
                                               required/>
                                        <button type="button"
                                                className={`toggle-pw-btn ${showLoginPw ? "active" : ""}`}
                                                onClick={() => setShowLoginPw(!showLoginPw)}
                                                title={showLoginPw ? "Hide password" : "Show password"}><EyeIcon/>
                                        </button>
                                    </div>

                                    <button type="submit"
                                            disabled={loading}>{loading ? "Logging in..." : t.login}</button>
                                </form>
                            )}

                            {status.text && <p className={`status-msg ${status.type}`}>{status.text}</p>}
                        </div>
                    </div>
                </div>
            )}

            <footer className="site-footer">
                <strong>BloomPath</strong>
                <div className="footer-links">
                    <button type="button" onClick={() => {
                        setPendingOrderStore(null);
                        setPublicView("landing");
                        document.getElementById("business-guideline-section")?.scrollIntoView({ behavior: "smooth" });
                    }}>
                        {lang === "si" ? "ව්‍යාපාර මාර්ගෝපදේශය" : "Business Guideline"}
                    </button>
                    <button type="button" onClick={() => {
                        setPendingOrderStore(null);
                        setPublicView("landing");
                        document.getElementById("questions-section")?.scrollIntoView({ behavior: "smooth" });
                    }}>
                        {t.faqTitle}
                    </button>
                    <button type="button" onClick={() => openAuth("login", "", false)}>Admin Response Dashboard
                    </button>
                    <button type="button" onClick={() => openAuth("register", "", false)}>Create Owner Account
                    </button>
                </div>
            </footer>
        </div>
    );
}