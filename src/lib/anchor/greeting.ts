const GREETINGS = [
  "Hey. I'm Anchor. However your day's been going, this is a space to set some of it down. What's on your mind?",
  "Hi there. No agenda here — just somewhere to think out loud. How are you, really?",
  "Hey, I'm glad you're here. Whatever you're carrying today, you don't have to hold it alone. What's going on?",
  "Hi. This is your space to slow down for a moment. How are you feeling right now?",
  "Hey. I'm Anchor — here to listen, not to fix. What would feel good to talk about?",
];

export function buildGreeting(): string {
  const hour = new Date().getHours();
  let timePrefix = "";
  if (hour < 12) timePrefix = "Good morning. ";
  else if (hour < 17) timePrefix = "Good afternoon. ";
  else if (hour < 21) timePrefix = "Good evening. ";
  else timePrefix = "";

  const base = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  return timePrefix + base;
}
