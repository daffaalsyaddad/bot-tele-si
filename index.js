require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');

// --- 1. SETUP WEB SERVER (SISTEM ANTI-TIDUR HUGGING FACE) ---
const app = express();
app.get('/', (req, res) => {
    res.send('Asisten SI-UNRI is ON and Running 24/7!');
});
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`[SYSTEM] Web server is awake on port ${port}`);
});

// --- 2. INISIALISASI BOT & AI ---
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); 

// --- 3. BACA DATA STATIS (KNOWLEDGE BASE) ---
const knowledgePath = path.join(__dirname, 'knowledge-si.json');
let knowledgeData = "Tidak ada data spesifik.";
try {
    knowledgeData = fs.readFileSync(knowledgePath, 'utf8');
    console.log('[SYSTEM] 📥 Knowledge base loaded successfully.');
} catch (error) {
    console.error('[ERROR] Failed to read knowledge-si.json:', error);
}

// --- 4. FUNGSI SCRAPPING (AMBIL DATA DINAMIS DARI WEB UNRI) ---
async function fetchUnriNews() {
    try {
        // Proses "Terbang" ke server UNRI (maksimal nunggu 5 detik)
        const { data } = await axios.get('https://unri.ac.id/category/berita/', { timeout: 5000 });
        const $ = cheerio.load(data);
        let newsList = "";
        
        // Mengambil 3 judul berita teratas
        $('.entry-title a').each((i, el) => {
            if (i < 3) newsList += `- ${$(el).text().trim()}\n`;
        });
        
        return newsList || "Belum ada berita terbaru yang bisa diambil.";
    } catch (error) {
        console.error("[SCRAP ERROR]:", error.message);
        return "Gagal mengambil berita dari website UNRI. Server kampus mungkin sedang sibuk.";
    }
}

// --- 5. TAMPILAN AWAL (COMMAND /START) ---
bot.start((ctx) => {
    const welcomeMessage = `Halo ${ctx.from.first_name}! 👋\n\nSelamat datang di *Asisten Digital SI-UNRI*.\nAda yang bisa dibantu hari ini?`;
    return ctx.replyWithMarkdown(welcomeMessage, Markup.keyboard([
        ['📚 Info Kuliah', '👨‍🏫 Profil Dosen'],
        ['📰 Berita Kampus', '❓ Bebas Tanya AI']
    ]).resize());
});

// Respon Cepat Tombol Menu
bot.hears('📚 Info Kuliah', (ctx) => ctx.reply('Silakan tanyakan nama mata kuliah atau jadwal yang ingin kamu cari tahu.'));
bot.hears('👨‍🏫 Profil Dosen', (ctx) => ctx.reply('Sebutkan nama dosen SI-UNRI yang ingin kamu cek profilnya.'));

// --- 6. LOGIC UTAMA (CHAT & KECERDASAN BUATAN) ---
bot.on('text', async (ctx) => {
    const userMessage = ctx.message.text;
    const lowerMessage = userMessage.toLowerCase();
    
    // Abaikan chat kalau user cuma mencet tombol menu
    const ignoreList = ['📚 info kuliah', '👨‍🏫 profil dosen', '📰 berita kampus', '❓ bebas tanya ai'];
    if (ignoreList.includes(lowerMessage)) return;

    // Munculkan status "Typing..." di HP user
    await ctx.sendChatAction('typing');
    const processingMsg = await ctx.reply('⏳ _Sebentar ya, asisten sedang merangkum informasi..._', { parse_mode: 'Markdown' });

    try {
        let additionalContext = "";

        // TRIGGER SCRAPPING: Cuma jalan kalau user ngetik kata "berita" atau "terbaru"
        if (lowerMessage.includes('berita') || lowerMessage.includes('terbaru') || lowerMessage.includes('info kampus')) {
            await ctx.telegram.editMessageText(ctx.chat.id, processingMsg.message_id, undefined, '🔎 _Sedang menarik data berita aktual dari website UNRI..._', { parse_mode: 'Markdown' });
            const liveNews = await fetchUnriNews();
            additionalContext = `\n\nBERITA TERBARU DARI WEBSITE UNRI (HASIL SCRAPPING HARI INI):\n${liveNews}`;
        }

        // SYSTEM PROMPT GEMINI (OTAK BOT)
        const prompt = `
        CONTEXT:
        Kamu adalah Asisten Virtual cerdas, ramah, dan profesional untuk mahasiswa Sistem Informasi Universitas Riau (SI-UNRI).
        Kreator dan pengembang utama bot ini adalah mahasiswa bernama Alfirman (NIM: 2403125922). Jika ada yang bertanya siapa pembuatmu, sebutkan detail kreatormu dengan bangga.

        DATA PENGETAHUAN (STATIS):
        ${knowledgeData}
        ${additionalContext}

        PERTANYAAN USER:
        ${userMessage}

        INSTRUCTIONS:
        1. Jawab menggunakan bahasa Indonesia yang santai, asik, tapi tetap sopan selayaknya asisten kampus.
        2. Gunakan DATA PENGETAHUAN di atas sebagai panduan utama. Jika ada BERITA TERBARU, rangkum dan sertakan dalam jawabanmu.
        3. Jika informasi yang ditanya tidak ada di data, jangan mengarang bebas. Katakan saja kamu belum punya informasinya.
        4. Gunakan format yang rapi dan enak dibaca di layar HP (gunakan bullet points, bold, atau emoji secukupnya).
        5. DILARANG KERAS menampilkan proses berpikir atau tag <think>.
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const aiText = response.text();

        // Hapus pesan "loading" dan kirim hasil akhir
        await ctx.deleteMessage(processingMsg.message_id).catch(() => {});
        await ctx.reply(aiText, { parse_mode: 'Markdown' });

    } catch (error) {
        console.error('❌ [GEMINI/BOT ERROR]:', error);
        await ctx.deleteMessage(processingMsg.message_id).catch(() => {});
        await ctx.reply("🙏 Waduh, maaf ya. Server Google atau koneksiku lagi agak sibuk nih. Boleh coba ketik lagi pertanyaannya?");
    }
});

// --- 7. NYALAKAN MESIN ---
bot.launch().then(() => {
    console.log('[SYSTEM] 🚀 SI-UNRI Bot (Google API + Web Scrapper) is officially RUNNING!');
});

// --- 8. KEAMANAN SHUTDOWN ---
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));