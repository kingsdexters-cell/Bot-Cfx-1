require('dotenv').config();
const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    ComponentType 
} = require('discord.js');
const axios = require('axios');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const SERVER_SHORTCUTS = {
    'townshine': '5oopzmd',
    'cr': 'kr7k7d',
    'satumimpi': '6gk4e4',
    'lp': 'eql83a',
    'gp': 'vgaqm5',
    'vmachi': '6my3348',
    'ckrp': 'dgg3oly',
    'rk': 'qqa8gy6',
    'kisah nusantara': 'gad5d7z',
    'idp': 'bak4pl',
    'jing': '6gqrq4',
};

client.once('clientReady', () => {
    console.log(`🤖 Bot Tracker Server FiveM Online sebagai ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    if (message.content.startsWith('!kingsinfo')) {
        const args = message.content.split(' ').slice(1);
        
        if (args.length === 0) {
            return message.reply('❌ Masukkan nama server/kode CFX! Contoh: `!kingsinfo townshine` atau `!kingsinfo townshine pf`');
        }

        const serverInput = args[0].toLowerCase();
        const searchFilter = args[1] ? args[1].toLowerCase() : null;

        try {
            let cfxCode = serverInput;

            if (SERVER_SHORTCUTS[serverInput]) {
                cfxCode = SERVER_SHORTCUTS[serverInput];
            } else if (serverInput.length > 8) {
                const searchResponse = await axios.get(`https://servers-frontend.fivem.net/api/servers/search?query=${encodeURIComponent(serverInput)}`, {
                    headers: { 'User-Agent': 'Mozilla/5.0' },
                    timeout: 10000
                });

                const searchResults = searchResponse.data;
                if (!searchResults || searchResults.length === 0) {
                    return message.reply(`❌ Tidak ditemukan server dengan nama \`${serverInput}\`.`);
                }
                cfxCode = searchResults[0].EndPoint;
            }

            const response = await axios.get(`https://frontend.cfx-services.net/api/servers/single/${cfxCode}`, {
                headers: { 'User-Agent': 'Mozilla/5.0' },
                timeout: 10000
            });

            const serverData = response.data.Data;
            const players = serverData.players || [];

            let filteredPlayers = players;
            if (searchFilter) {
                filteredPlayers = players.filter(p => p.name.toLowerCase().includes(searchFilter));
            }

            // --- PROSES PECAH HALAMAN (PAGINATION) ---
            let playerChunks = [];
            let currentChunk = '';

            filteredPlayers.forEach((p) => {
                let formattedName = p.name;
                if (searchFilter) {
                    const regex = new RegExp(`(${searchFilter})`, 'gi');
                    formattedName = p.name.replace(regex, '**$1**');
                } else {
                    formattedName = `**${p.name}**`;
                }

                const line = `\`${p.id}\` ${formattedName} \`${p.ping}ms\`\n`;

                if ((currentChunk + line).length > 950) {
                    playerChunks.push(currentChunk);
                    currentChunk = line;
                } else {
                    currentChunk += line;
                }
            });
            if (currentChunk) playerChunks.push(currentChunk);

            if (playerChunks.length === 0) {
                playerChunks.push(searchFilter ? `Tidak ada pemain yang mengandung kata **"${searchFilter}"**.` : 'Tidak ada pemain online.');
            }

            // Function pembuat Embed sesuai halaman
            const generateEmbed = (pageIndex) => {
                const serverName = serverData.hostname.replace(/\^[0-9]/g, '');
                const serverBuild = serverData.vars?.sv_enforceGameBuild || 'Unknown';
                const serverLocale = serverData.vars?.locale || 'id-ID';

                const embed = new EmbedBuilder()
                    .setTitle(serverName)
                    .setColor('#2B2D31')
                    .addFields(
                        { name: '👤 Jumlah Pemain', value: `\`${serverData.clients}/${serverData.sv_maxclients}\`` },
                        { name: '🛠️ Versi Build', value: `\`${serverBuild}\`` },
                        { name: '🌐 Lokasi', value: `\`${serverLocale}\`` },
                        { name: `Daftar Player (Halaman ${pageIndex + 1}/${playerChunks.length})`, value: playerChunks[pageIndex] }
                    )
                    .setTimestamp();

                if (searchFilter) {
                    embed.setDescription(`Hasil pencarian untuk: **${searchFilter}**`);
                }
                if (serverData.ownerAvatar) {
                    embed.setThumbnail(serverData.ownerAvatar);
                }

                return embed;
            };

            let currentPage = 0;

            // Jika hanya 1 halaman, kirim tanpa tombol
            if (playerChunks.length === 1) {
                return await message.reply({ embeds: [generateEmbed(0)] });
            }

            // Bikin Tombol Next & Prev
            const prevButton = new ButtonBuilder()
                .setCustomId('prev')
                .setEmoji('⬅️')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(true); // Halaman 1, tombol prev mati

            const nextButton = new ButtonBuilder()
                .setCustomId('next')
                .setEmoji('➡️')
                .setStyle(ButtonStyle.Primary);

            const row = new ActionRowBuilder().addComponents(prevButton, nextButton);

            const responseMessage = await message.reply({
                embeds: [generateEmbed(currentPage)],
                components: [row]
            });

            // Kolektor Klik Tombol (Aktif selama 2 Menit)
            const collector = responseMessage.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 120000 
            });

            collector.on('collect', async (interaction) => {
                // Pastikan yang bisa pencet tombol cuma orang yang ngetik command
                if (interaction.user.id !== message.author.id) {
                    return interaction.reply({ content: '❌ Kamu tidak bisa mengontrol halaman ini.', ephemeral: true });
                }

                if (interaction.customId === 'prev') {
                    if (currentPage > 0) currentPage--;
                } else if (interaction.customId === 'next') {
                    if (currentPage < playerChunks.length - 1) currentPage++;
                }

                // Update status tombol (aktif/mati di halaman awal & akhir)
                prevButton.setDisabled(currentPage === 0);
                nextButton.setDisabled(currentPage === playerChunks.length - 1);

                await interaction.update({
                    embeds: [generateEmbed(currentPage)],
                    components: [new ActionRowBuilder().addComponents(prevButton, nextButton)]
                });
            });

            // Kalau waktu habis (2 menit), matikan tombolnya
            collector.on('end', () => {
                prevButton.setDisabled(true);
                nextButton.setDisabled(true);
                responseMessage.edit({
                    components: [new ActionRowBuilder().addComponents(prevButton, nextButton)]
                }).catch(() => {});
            });

        } catch (error) {
            console.error(error.message);
            await message.reply(`❌ Kode/Nama \`${serverInput}\` tidak valid, typo, atau server sedang offline.`);
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
