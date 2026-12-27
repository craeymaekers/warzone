import { rnd } from './util.js';

/** What the bugs say. {me}, {foe} and {weapon} are filled in at runtime. */
const LINES = {
  turn: ['Oh good. Me again.', 'I was napping.', 'Fine. I’ll do it myself.', 'Let me cook.', 'Watch and learn, larvae.', 'Main character moment.', 'Is it Friday yet?', 'I woke up like this. Angry.', 'Hold my nectar.', 'Do I get paid for this?', 'I’ve watched a tutorial.', 'Let’s make poor choices.', 'New turn, who dis?', 'I read the manual. Half of it.', 'My mum thinks I’m a pacifist.'],
  turnLow: ['This is fine.', 'I’m held together by spite.', 'It’s only a flesh wound.', 'I can see my ancestors.', 'Living my best life. Briefly.', 'Low battery. Please charge me.'],
  turnLast: ['So it’s just me. Typical.', 'Group project energy.', 'One of me. They’re doomed.', 'I carry this team. Literally all of it.'],
  fire: ['Special delivery!', 'Yeet!', 'Catch!', 'Return to sender!', 'Per my last rocket…', 'You’ve got mail.', 'Trust me, I’m a professional.', 'Science!', 'Kind regards!', 'Physics, do your thing.', 'No refunds!', 'Calculated.', 'This one’s for my therapist.'],
  sling: ['Budget cuts.', 'Rock beats {foe}.', 'Artisanal gravel!', 'Old school.'],
  gun: ['Achoo!', 'Seasoned to taste.', 'Mind the gap.', 'Stapled. Next.'],
  melee: ['Bonk.', 'Personal space!', 'Tag. You’re it.', 'En garde, crumb!'],
  drop: ['Dropped something. Bye!', 'Not my problem now.', 'Nope nope nope nope.'],
  holy: ['Behold: brunch.', 'Four pounds fifty EACH.', 'Hallelujah, extra guac.'],
  wasp: ['Kevin, sic ’em.', 'He’s not trained. He’s just like that.'],
  pigeon: ['Coo coo, my friend.', 'Air support has been fed.'],
  boot: ['Bring the shoe.', 'Look up.', 'And now, a word from a foot.'],
  spray: ['Smells like chemicals and regret.', 'New fragrance: “Leave.”'],
  skip: ['I’m going outside. I AM outside.', 'Violence isn’t always the answer. Today.', 'Self-care turn.'],
  jet: ['Shaken AND stirred!', 'I believe I can… oh no.'],
  portal: ['I was never here.', 'New spot. Same attitude.'],
  stick: ['Load-bearing snack.', 'Up to code. Whose code? Unclear.'],
  drill: ['Sorry, neighbours!', 'Can you dig it?'],
  hit: ['Ow! My everything!', 'Emotional damage!', 'I felt that in my larva stage.', 'Rude.', 'Not the face!', 'I’m telling my mum.', 'That was my good side!', 'Ow. One star.', 'Unsubscribe!', 'I’d like to speak to a manager.', 'Oof.', 'Really? REALLY?', 'My antennae!', 'Why are you like this?'],
  hitSmall: ['Was that it?', 'My nan hits harder.', 'Tickles.', 'Is that a breeze?', 'Cute.', 'Barely an inconvenience.'],
  hitFriend: ['WE ARE ON THE SAME TEAM.', 'Wrong bug, genius!', 'Check. Your. Fire.', 'I’m the same colour as you!', 'Et tu, {foe}?', 'With friends like you…'],
  selfHurt: ['I meant to do that.', 'Task failed successfully.', 'Tactical self-own.', 'Nobody saw that, right?', 'The floor attacked first.', 'I’m my own worst enemy. Confirmed.'],
  miss: ['Warning shot.', 'The wind did that.', 'Lag.', 'I was aiming for the scenery.', 'That dirt had it coming.', 'My controller’s broken.', 'It’s called landscaping.', 'Modern art. You wouldn’t get it.', 'Sun was in my eyes. All of them.'],
  missTaunt: ['Skill issue.', 'Did you aim with your feet?', 'Bold strategy.', 'Swing and a miss.', 'Have you tried looking?', 'Ten out of ten. For effort.', 'The ground is devastated.', 'Is this your first day?', 'I’ve seen better aim from soup.', 'Riveting stuff.'],
  near: ['I felt the breeze!', 'Too close! Too close!', 'My life flashed by. It was mostly mud.', 'Watch it!', 'You almost had me. Almost.'],
  kill: ['Get rekt. Respectfully.', 'Press F.', 'And stay squished!', 'Next.', 'Another satisfied customer.', 'Too easy.', 'gg ez.', 'Deal with it.', 'Skill issue, {foe}.', 'Somebody had to.'],
  death: ['Tell my eggs… I had eggs?', 'Delete my browser history.', 'I regret everything. Mostly you.', 'Worst. Picnic. Ever.', 'I should’ve been a butterfly.', 'Respawn? No? Okay then.', 'I was two days from metamorphosis.', 'Avenge me. Or don’t. Whatever.', 'See you in the compost.', 'Remember me as taller.', 'So that’s what the light is. A bug zapper.', 'I left the oven on.', 'Bury me with my snacks.'],
  drown: ['I can’t swiiiim—', 'Bold of you to assume I float.', 'Glub. Sarcastically.', 'It’s not even warm!', 'Tell them I looked cool—'],
  survive: ['Nuclear-proof, baby.', 'You’ll have to do better.', 'I’ve survived worse. Tuesdays.', 'Error 404: death not found.'],
  fall: ['Gravity: still undefeated.', 'Stuck the landing. Face first.', 'My knees! All of them!', 'I meant to be shorter.'],
  poison: ['I taste colours.', 'Is it meant to tingle?', 'Cough. I’m fine. Cough.', 'Eau de no.'],
  crate: ['Ooh, unboxing time!', 'Free stuff!', 'Finders keepers.', 'Mine now.', 'Loot!'],
  heal: ['Plaster fixes everything.', 'Ahh. That’s the stuff.', 'Healed. Still bitter.'],
  idle: ['Any day now.', 'Are we a statue?', 'I’m ageing here.', 'My lifespan is six weeks. HURRY.', 'Did they go to the loo?', 'Hello? Is this thing on?', 'Take your time. No, really. Ugh.', 'Somebody poke them.'],
  panic: ['Incoming!', 'Not like this!', 'Nope!', 'Who brought THAT?!', 'Uh-oh.', 'Mummy!'],
  cheer: ['Nice one.', 'That’s our bug!', 'Someone clip that!', 'Sheesh.', 'Ha! Get it?', 'Do it again!'],
  boo: ['Boo.', 'Wow. Classy.', 'We’ll remember that.', 'Reported.', 'That’s coming out of your wages.'],
  timeout: ['I was THINKING.', 'And… nothing. Great.', 'Turn wasted. Vintage me.'],
  flood: ['Who left the tap on?!', 'I didn’t pack a snorkel.', 'Beachfront property!'],
  win: ['We won. Obviously.', 'I’d like to thank me.', 'Undefeated since today.', 'Somebody screenshot this!'],
  taunt: ['Come at me, crumb.', 'You couldn’t hit a barn from inside it.', 'I’m not trapped with you. Actually, I am.', 'Your aim is a rumour.', 'Look at me. I’m the pest now.', 'Cope.', 'Smell that? Victory. And compost.'],
};

const recent = [];
/** Pick a line, avoiding anything said recently. */
export function quip(key, vars = {}) {
  const all = LINES[key] || LINES.fire;
  const fresh = all.filter((l) => !recent.includes(l));
  const line = rnd.pick(fresh.length ? fresh : all);
  recent.push(line);
  if (recent.length > 45) recent.shift();
  return line.replace(/\{(\w+)\}/g, (_, k) => vars[k] || 'mate');
}

/** Top/bottom captions for meme cut-ins. */
export const MEMES = {
  miss: [['Aimed at the enemy', 'Hit the planet'], ['Nobody:', 'Absolutely nobody:  {me}:'], ['Brace yourselves', 'Excuses are coming'], ['Not sure if warning shot', 'Or just bad'], ['One does not simply', 'Miss by that much']],
  friendly: [['Friendly fire', 'Not that friendly'], ['Has one job', 'Shoots {foe}'], ['Teamwork', 'Makes the scream work']],
  multi: [['Buy one', 'Get one splat'], ['Two bugs', 'One boom'], ['Such boom', 'Very splat. Wow.']],
  big: [['Emotional damage', ''], ['It’s super effective', ''], ['That’s gonna', 'Leave a stain'], ['Right in the', 'Exoskeleton']],
  self: [['*record scratch*', 'Yep, that’s {me}. You’re probably wondering how they got here.']],
  squash: [['Shoe size:', 'Yes'], ['That boot has', 'No sole']],
};

const FIRST = ['Kevin', 'Brenda', 'Gregor S.', 'Big Larry', 'Crumbs', 'Mildew', 'Doug', 'Itchy', 'Barb', 'Nugget', 'Sir Bitesalot', 'Pebbles', 'Dave', 'Agnes', 'Moist Tony', 'Legs', 'Beans', 'Tax Evader', 'Lil’ Gary', 'Susan', 'Crunchy', 'Professor Goo', 'Dr. Itch', 'Bogdan', 'Wheels', 'Noodle', 'Regret', 'Captain Ooze', 'Sock', 'Phil', 'Grandma', 'Bitey', 'The Intern', 'Clive', 'Lord Mulch', 'Todd', 'Spud', 'Turbo', 'Debra', 'Oops', 'Stinky Pete', 'Chonk', 'Fern', 'Uncle Ick'];
export const bugNames = (n) => rnd.shuffle(FIRST).slice(0, n);
