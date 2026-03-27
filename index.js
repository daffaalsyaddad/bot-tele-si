require('dotenv').config();


const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const express = require('express'); // ALAT BARU KITA

// --- SETUP WEB SERVER (SISTEM ANTI-TIDUR) ---
const app = express();
app.get('/', (req, res) => {
    res.send('Bot SI-UNRI is ON and Running 24/7!');
});
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`[SYSTEM] Web server is awake on port ${port}`);
});

// 1. Inisialisasi Bot & AI
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); // Versi paling kencang & stabil

// 2. Baca Knowledge Base
const knowledgePath = path.join(__dirname, 'knowledge-si.json');
let knowledgeData = "No specific data loaded.";
try {
    knowledgeData = fs.readFileSync(knowledgePath, 'utf8');
    console.log('[SYSTEM] 📥 Knowledge base loaded successfully.');
} catch (error) {
    console.error('[ERROR] Failed to read knowledge-si.json:', error);
}

// 3. Command /start
bot.start((ctx) => {
    const welcomeMessage = `Hello ${ctx.from.first_name}! 👋\n\nWelcome to *SI-UNRI Professional Assistant*.\nHow can I help you today?`;
    return ctx.replyWithMarkdown(welcomeMessage, Markup.keyboard([
        ['📚 Courses', '👨‍🏫 Lecturers'],
        ['🔗 Links', '❓ Ask AI']
    ]).resize());
});

// Shortcut Buttons (Bisa kamu tambahkan logic commandnya di bawah)
bot.hears('📚 Courses', (ctx) => ctx.reply('Please type /matkul to see the list.'));
bot.hears('👨‍🏫 Lecturers', (ctx) => ctx.reply('Please type /dosen to see the profile.'));

// 4. Event Listener Text (Direct to Google Gemini)
bot.on('text', async (ctx) => {
    const userMessage = ctx.message.text;
    const ignoreList = ['📚 Courses', '👨‍🏫 Lecturers', '🔗 Links', '❓ Ask AI'];
    if (ignoreList.includes(userMessage)) return;

    const processingMsg = await ctx.reply('⏳ _Thinking..._', { parse_mode: 'Markdown' });

    try {
        // System Prompt yang JAUH lebih kuat
        // System Prompt versi Bahasa Indonesia yang asik dan sopan
        const prompt = `
        CONTEXT:
        Kamu adalah Asisten Virtual yang sangat profesional, ramah, dan sangat membantu untuk Program Studi Sistem Informasi Universitas Riau (SI-UNRI). Gunakan bahasa Indonesia yang baik, sopan, dan mudah dipahami selayaknya asisten kampus yang melayani mahasiswa.
        
        DATA PENGETAHUAN:
        ${knowledgeData}

        PERTANYAAN USER:
        ${userMessage}

        INSTRUCTIONS:
        1. Jawab HANYA menggunakan bahasa Indonesia.
        2. Gunakan DATA PENGETAHUAN di atas untuk menjawab pertanyaan dengan akurat.
        3. Jika jawaban tidak ada di dalam data tersebut, katakan dengan sopan bahwa kamu belum memiliki informasi tersebut. Jangan mengarang data!
        4. Jawab dengan format teks yang rapi (gunakan bullet points jika perlu).
        5. Jangan pernah menggunakan tag <think> atau menampilkan proses berpikirmu.
        `;

        // Request ke Google Gemini (Metode POST - Anti Error 400)
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const aiText = response.text();

        await ctx.deleteMessage(processingMsg.message_id).catch(() => {});
        await ctx.reply(aiText, { parse_mode: 'Markdown' });

    } catch (error) {
        console.error('❌ [GEMINI PRO ERROR]:', error);
        await ctx.deleteMessage(processingMsg.message_id).catch(() => {});
        await ctx.reply("🙏 I apologize, I'm having trouble connecting to Google's server. Please try again in a moment.");
    }
});

// 5. Launch
bot.launch().then(() => {
    console.log('[SYSTEM] 🚀 SI-UNRI Bot (Google Official Mode) is running!');
});

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));