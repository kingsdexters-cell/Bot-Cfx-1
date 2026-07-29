const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.once('ready', () => {
    console.log(`🤖 Modul Server List Aktif dengan Singkatan!`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    if (message.content.toLowerCase() === '!serverlist') {
        const daftarServer = [
            'Townshine Roleplay (Townshine)',
            'CR Roleplay (Cr)',
            'Satu Mimpi Roleplay (Satu mimpi)',
            'Last Paradise Roleplay (Lp)',
            'Garuda Prime Roleplay (Gp)',
            'V-Machi Roleplay (Vmachi)',
            'Cerita Kita Roleplay (Ckrp)',
            'Rumah Kita Roleplay (Rk)',
            'Kisah Nusantara Roleplay (Kisah nusantara)',
            'Indopride Roleplay (Idp)',
            'Jing Arena (Jing)',
        ];

        // Format teks poin-poin tebal
        const kontenTeks = daftarServer.map(server => `• **${server}**`).join('\n');

        // Membuat tampilan kotak Embed yang rapi dan elegan
        const embedList = new EmbedBuilder()
            .setTitle('📋 DAFTAR SERVER & SHORTCUT COMMAND')
            .setDescription(kontenTeks)
            .setColor('#2B2D31')
            .setTimestamp();

        // Mengirimkan dalam bentuk embed
        await message.channel.send({ embeds: [embedList] });
    }
});

client.login(process.env.DISCORD_TOKEN);
