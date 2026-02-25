// ===============================
//   STARS/PREMIUM BOT
//   RAILWAY.APP UCHUN
// ===============================

const { Telegraf, Markup } = require('telegraf');
const express = require('express');
const crypto = require('crypto');

const TOKEN = "8716437486:AAG3qCjQ32wdF2c1s0EiD_Zm3wKYuBDQeho";
const ADMIN_ID = 7705853975;

// KARTA MA'LUMOTLARI
const KARTA = {
    raqam: "9860 1701 1565 4502",
    ism: "ERGASHEV TOHIRJON",
    bank: "Humo"
};

const bot = new Telegraf(TOKEN);
const app = express();
app.use(express.json());

// ================= DATA =================
let orders = {};
let orderCounter = 1000;
const userStep = {};

// ================= SHIFRLASH =================
function getShortId(id) {
    try {
        const hash = crypto.createHash('md5').update(id.toString()).digest('hex');
        return hash.substring(0, 8).toUpperCase();
    } catch (error) {
        return id.toString();
    }
}

// ================= KLAVIATURALAR =================
const userMainKeyboard = Markup.keyboard([["⭐ Stars"], ["💎 Premium"]]).resize();

const starsMenu = Markup.keyboard([
    ["50⭐ - 11000", "100⭐ - 21500"],
    ["250⭐ - 53000", "500⭐ - 103000"],
    ["1000⭐ - 195000", "⬅️ Orqaga"]
]).resize();

const premiumMenu = Markup.keyboard([
    ["1 oy - 55000", "3 oy - 165000"],
    ["6 oy - 230000", "12 oy - 400000"],
    ["⬅️ Orqaga"]
]).resize();

const adminMainKeyboard = Markup.keyboard([
    ["📦 Buyurtmalar", "📊 Statistika"],
    ["⚙️ Sozlamalar"]
]).resize();

// ================= WEBHOOK =================
app.post(`/webhook/${TOKEN}`, (req, res) => {
    bot.handleUpdate(req.body);
    res.sendStatus(200);
});

// ================= /start =================
bot.start(async (ctx) => {
    try {
        const userId = ctx.from.id;
        
        if(userId == ADMIN_ID) {
            userStep[userId] = "admin_main";
            await ctx.reply(
                "👑 *ADMIN PANELI*",
                {
                    parse_mode: "Markdown",
                    reply_markup: adminMainKeyboard.reply_markup
                }
            );
        } else {
            userStep[userId] = "main_menu";
            await ctx.reply(
                "🌟 *Xush kelibsiz!*\n\nXizmat tanlang:",
                {
                    parse_mode: "Markdown",
                    reply_markup: userMainKeyboard.reply_markup
                }
            );
        }
    } catch (error) {
        console.log("Start xatosi:", error.message);
    }
});

// ================= STARS =================
bot.hears("⭐ Stars", async (ctx) => {
    if(ctx.from.id == ADMIN_ID) {
        await ctx.reply("Admin panelidasiz", adminMainKeyboard);
        return;
    }
    userStep[ctx.from.id] = "select_stars";
    await ctx.reply("⭐ Stars narxlari:", starsMenu);
});

// ================= PREMIUM =================
bot.hears("💎 Premium", async (ctx) => {
    if(ctx.from.id == ADMIN_ID) {
        await ctx.reply("Admin panelidasiz", adminMainKeyboard);
        return;
    }
    userStep[ctx.from.id] = "select_premium";
    await ctx.reply("💎 Premium narxlari:", premiumMenu);
});

// ================= NARXLAR =================
const narxlar = [
    "50⭐ - 11000", "100⭐ - 21500", "250⭐ - 53000", 
    "500⭐ - 103000", "1000⭐ - 195000",
    "1 oy - 55000", "3 oy - 165000", "6 oy - 230000", "12 oy - 400000"
];

narxlar.forEach(narx => {
    bot.hears(narx, async (ctx) => {
        const sum = narx.split("-")[1].trim();
        const orderId = orderCounter++;
        const shortId = getShortId(orderId);
        
        orders[orderId] = {
            orderId, shortId, userId: ctx.from.id,
            sum: parseInt(sum), status: "waiting_chek",
            createdAt: new Date().toLocaleString()
        };
        
        await ctx.reply(
            `✅ *Buyurtma qabul qilindi!*\n\n` +
            `📋 *ID:* \`${shortId}\`\n` +
            `💰 *Summa:* ${sum} so'm\n\n` +
            `💳 *TO'LOV MA'LUMOTLARI:*\n` +
            `Karta: \`${KARTA.raqam}\`\n` +
            `Ism: ${KARTA.ism}\n` +
            `Bank: ${KARTA.bank}\n\n` +
            `📸 To'lov qilgach, CHEKNI yuboring!`,
            { parse_mode: "Markdown" }
        );
    });
});

// ================= ORQAGA =================
bot.hears("⬅️ Orqaga", async (ctx) => {
    if(ctx.from.id == ADMIN_ID) {
        await ctx.reply("Admin panel", adminMainKeyboard);
    } else {
        await ctx.reply("Asosiy menyu:", userMainKeyboard);
    }
});

// ================= CHEK QABUL QILISH =================
bot.on(['photo', 'document'], async (ctx) => {
    try {
        const userId = ctx.from.id;
        if(userId == ADMIN_ID) return;
        
        // Eng oxirgi buyurtmani topish
        const userOrders = Object.values(orders)
            .filter(o => o.userId == userId && o.status == "waiting_chek")
            .sort((a, b) => b.orderId - a.orderId);
        
        if(userOrders.length == 0) {
            await ctx.reply("❌ Avval buyurtma yarating!");
            return;
        }
        
        const order = userOrders[0];
        order.status = "waiting_admin";
        
        const fileId = ctx.message.photo 
            ? ctx.message.photo[ctx.message.photo.length-1].file_id 
            : ctx.message.document.file_id;
        
        await ctx.reply(
            `✅ *Chek qabul qilindi!*\n\n` +
            `📋 *ID:* \`${order.shortId}\`\n` +
            `⏳ Admin tekshirishi kutilmoqda...`,
            { parse_mode: "Markdown" }
        );
        
        // Admin ga xabar
        const caption = 
            `💰 *YANGI TO'LOV*\n\n` +
            `📋 *ID:* \`${order.shortId}\`\n` +
            `👤 *User:* ${ctx.from.username || ctx.from.id}\n` +
            `💰 *Summa:* ${order.sum} so'm`;
        
        if(ctx.message.photo) {
            await ctx.telegram.sendPhoto(ADMIN_ID, fileId, { caption, parse_mode: "Markdown" });
        } else {
            await ctx.telegram.sendDocument(ADMIN_ID, fileId, { caption, parse_mode: "Markdown" });
        }
    } catch (error) {
        console.log("Chek xatosi:", error.message);
    }
});

// ================= ADMIN =================
bot.hears("📦 Buyurtmalar", async (ctx) => {
    if(ctx.from.id != ADMIN_ID) return;
    
    const waiting = Object.values(orders).filter(o => o.status == "waiting_admin");
    
    if(waiting.length == 0) {
        await ctx.reply("📭 Yangi buyurtmalar yo'q");
        return;
    }
    
    for(const order of waiting) {
        await ctx.reply(
            `📋 *Buyurtma:* \`${order.shortId}\`\n` +
            `💰 *Summa:* ${order.sum} so'm\n` +
            `👤 *User:* ${order.userId}`,
            { parse_mode: "Markdown" }
        );
    }
});

bot.hears("📊 Statistika", async (ctx) => {
    if(ctx.from.id != ADMIN_ID) return;
    
    const total = Object.keys(orders).length;
    const waiting = Object.values(orders).filter(o => o.status == "waiting_admin").length;
    const completed = Object.values(orders).filter(o => o.status == "completed").length;
    
    await ctx.reply(
        `📊 *STATISTIKA*\n\n` +
        `📦 Jami: *${total}*\n` +
        `⏳ Kutilayotgan: *${waiting}*\n` +
        `✅ Tasdiqlangan: *${completed}*`,
        { parse_mode: "Markdown" }
    );
});

// ================= ID =================
bot.command('id', async (ctx) => {
    await ctx.reply(`Sizning ID: ${ctx.from.id}`);
});

// ================= SERVER =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    console.log(`✅ Server ${PORT}-portda ishga tushdi`);
    
    // Webhook o'rnatish
    const webhookUrl = `https://stars-bot.up.railway.app/webhook/${TOKEN}`;
    try {
        await bot.telegram.setWebhook(webhookUrl);
        console.log(`✅ Webhook o'rnatildi: ${webhookUrl}`);
    } catch (error) {
        console.log("❌ Webhook xatosi:", error.message);
    }
});

console.log("✅ BOT ISHGA TUSHDI!");
console.log(`👑 Admin ID: ${ADMIN_ID}`);
console.log(`💳 Karta: ${KARTA.raqam}`);