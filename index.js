const {
  Client,
  GatewayIntentBits,
  Partials
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.DirectMessages
  ],
  partials: [
    Partials.Channel
  ]
});

client.once("ready", () => {
  console.log(`Discord bot connected as ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {

  if (message.author.bot) return;

  // Ignore every server/channel message
  if (message.guild !== null) return;

  const text = message.content?.trim();

  if (!text) return;

  try {

    await message.channel.sendTyping();

    const response = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chatInput: text
      })
    });

    if (!response.ok) {
      throw new Error(`n8n returned HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data.output) {
      throw new Error("n8n returned no output");
    }

    const chunks = splitMessage(String(data.output), 1900);

    for (const chunk of chunks) {
      await message.channel.send(chunk);
    }

  } catch (error) {

    console.error(error);

    await message.channel.send(
      "Une erreur est survenue. Merci de réessayer dans quelques instants."
    );
  }
});

function splitMessage(text, maxLength) {
  const chunks = [];

  while (text.length > maxLength) {

    let splitAt = text.lastIndexOf("\n", maxLength);

    if (splitAt === -1) {
      splitAt = text.lastIndexOf(" ", maxLength);
    }

    if (splitAt === -1) {
      splitAt = maxLength;
    }

    chunks.push(text.slice(0, splitAt));
    text = text.slice(splitAt).trim();
  }

  if (text) {
    chunks.push(text);
  }

  return chunks;
}

client.login(process.env.DISCORD_TOKEN);
