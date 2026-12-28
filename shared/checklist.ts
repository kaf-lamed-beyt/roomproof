// the move-in checklist, written once for each place it's read in. the words, the rooms and the deposit
// rules all differ, so each region gets its own copy. the general one is what search engines get
interface Room { name: string; note?: string; items: string[] }
interface Copy {
  name?: string; // how the title says it: "for renters in …"
  lead: string;
  before: string[];
  rooms: Room[];
  forgotten: string;
  sameDay: string[];
  card: string;
  deposit: string; // the heading for the money part
  steps: [what: string, how: string][];
  rules: string; // html
  late: string;
  checked?: boolean; // its rules were looked up, so the page says when
}

const link = (url: string, text: string) => `<a href="${url}">${text}</a>`;

const GENERAL: Copy = {
  lead: "Do this on the day you get the keys, before your boxes cover the floor. If your landlord later blames you for something that was already there, you’ll have the photo.",
  before: [
    "Open the curtains and turn every light on.",
    "For each mark, take one photo from across the room and one close up. The first shows where it is, the second shows what it is.",
    "Put a coin or a key next to small marks, so their size is clear.",
    "If something’s broken, film it. A photo can’t show a tap that drips.",
    "Were you given a list of what’s in the place? Check it against the rooms, and write in anything it missed before you sign it.",
  ],
  rooms: [
    { name: "Every room", note: "Start with one photo from each corner, then go close on every mark.", items: ["All four walls, the ceiling and the floor", "Marks, holes, cracks and peeling paint", "Damp or mould, especially in corners and behind furniture", "Windows, locks and handles", "Curtains and blinds", "Stains, burns and worn patches on the floor", "Sockets, switches and lights", "Both sides of the door"] },
    { name: "Entrance", items: ["Front door, inside and out", "Locks and doorbell", "Scuffs along the walls", "Stairs and handrail"] },
    { name: "Living room", items: ["Sofa and chairs, with the cushions lifted", "Table tops and shelves", "Any heater, fan or air conditioner", "Any TV, stand or wall bracket"] },
    { name: "Kitchen", items: ["Inside the oven, and the top of the cooker", "Inside the fridge and freezer", "Washing machine, inside and out", "Counters, for burns, cuts and chips", "Inside the cupboards and under the sink", "Sink, taps and tiles"] },
    { name: "Bedrooms", items: ["Mattress, both sides", "Bed frame", "Inside the wardrobe and drawers", "The wall behind the bed"] },
    { name: "Bathroom", items: ["The seal round the bath or shower", "Tiles and the lines between them", "Taps and shower head", "Toilet, inside and round the base", "Chips in the bath or sink"] },
    { name: "Meters and keys", items: ["Every meter, with the numbers readable", "Every key you were given, laid out together", "Smoke alarms"] },
    { name: "Outside", note: "If you have any.", items: ["Garden or balcony", "Parking space", "Fences, gates and outside walls"] },
  ],
  forgotten: "Inside the oven, under the mattress, behind the sofa, the seal round the bath, and the tops of the doors. They’re easy to miss on day one and easy to spot when someone inspects the place at the end.",
  sameDay: [
    "Email the photos to your landlord or agent. Say when you took them and list the worst marks. Now they’ve seen them too, and the email has a date on it.",
    "Keep the original photos. The file often holds the date it was taken, and a screenshot or a copy sent by chat can lose it.",
    "Report anything that needs fixing in writing, even if you’ve already said it out loud.",
  ],
  card: "Add your photos room by room and get one PDF to send your landlord. When you leave, take them again and each one sits beside its match. Your photos stay on your device, there’s no account, and the draft is free.",
  deposit: "If your landlord wants to keep your deposit",
  steps: [
    ["Ask for the reasons in writing.", "You want to know what each amount is for, and what they have to back it up."],
    ["Send your photos of the same spot.", "Put move-in and move-out side by side, with the dates."],
    ["Remember wear and tear.", "A floor that has worn a little over three years of normal use isn’t damage. Say how long you lived there."],
    ["Agree what you can.", "You can accept one charge and dispute another."],
    ["Get someone neutral to decide.", "If you still can’t agree, many places have a deposit scheme, tribunal or small claims court for this. Ask early, because there’s often a time limit."],
  ],
  rules: `<h2>The rules where you live</h2>
<p>Deposit rules change from country to country, and often between states or cities. Search for your area’s housing department or a local tenants’ group, and ask how your deposit should be held, how soon you should get it back, and who settles a dispute.</p>`,
  late: "Take the photos today. They won’t prove what the place looked like on day one, but they show what was there before the rest of your stay. Leave the dates as they are, and tell your landlord what you found.",
};

const UK: Copy = {
  ...GENERAL,
  name: "the UK",
  before: [...GENERAL.before.slice(0, 4), "Were you given an inventory? Check it against the rooms, and write in anything it missed before you sign it."],
  rooms: [
    { name: "Every room", note: "Start with one photo from each corner, then go close on every mark.", items: ["All four walls, the ceiling and the floor", "Marks, holes, cracks and peeling paint", "Damp or mould, especially in corners and behind furniture", "Windows, sills, locks and handles", "Curtains, blinds and rails", "Carpet stains, burns and worn patches", "Sockets, switches and light fittings", "Both sides of the door"] },
    { name: "Entrance and hallway", items: ["Front door, inside and out", "Locks, letterbox and entry phone", "Scuffs along the walls", "Stairs and banister"] },
    { name: "Living room", items: ["Sofa and chairs, with the cushions lifted", "Table tops and shelves", "Radiators and any fireplace", "Any TV, stand or wall bracket"] },
    { name: "Kitchen", items: ["Inside the oven, the grill and its trays", "Hob and extractor fan", "Inside the fridge and freezer, including the seals", "Washing machine drawer and door seal", "Worktops, for burns, cuts and chips", "Inside the cupboards and under the sink", "Sink, taps and tiles"] },
    { name: "Bedrooms", items: ["Mattress, both sides", "Bed frame and slats", "Inside the wardrobe and drawers", "The wall behind the bed"] },
    { name: "Bathroom", items: ["Sealant round the bath and shower", "Grout and tiles", "Limescale on taps, the shower head and the screen", "Toilet, inside and round the base", "Chips in the bath or basin", "The extractor fan"] },
    { name: "Meters, keys and alarms", items: ["Gas, electricity and water meters, with the numbers readable", "Every key and fob you were given, laid out together", "Smoke and carbon monoxide alarms"] },
    { name: "Outside", note: "If you have any.", items: ["Garden, patio or balcony", "Bins, shed and fences", "Gutters and outside walls you can see"] },
  ],
  forgotten: "Inside the oven, under the mattress, behind the sofa, the sealant round the bath, and the tops of the doors. They’re easy to miss on day one and easy to spot at the check-out inspection.",
  steps: [
    ...GENERAL.steps.slice(0, 2),
    ["Remember wear and tear.", "A carpet that has worn thin over three years of normal use isn’t damage. Say how long you lived there."],
    GENERAL.steps[3],
    ["Go to the deposit scheme.", "If you still can’t agree, the scheme can decide for free by looking at evidence from both of you. There may be a time limit, so contact them soon after you move out."],
  ],
  rules: `<h2>Check your deposit is protected</h2>
<p>On most private tenancies your landlord has to put your deposit in an approved scheme, and tell you which one. How long they have depends on where you live:</p>
<ul class="plain">
<li><b>England and Wales:</b> ${link("https://www.gov.uk/tenancy-deposit-protection", "within 30 days")} of getting it. In a dispute, ${link("https://www.gov.uk/tenancy-deposit-protection/disputes-and-problems", "you both have to agree to use the scheme, and its decision is final")}.</li>
<li><b>Scotland:</b> ${link("https://www.mygov.scot/tenant-deposits/protection", "within 30 working days")} of the tenancy starting.</li>
<li><b>Northern Ireland:</b> ${link("https://www.nidirect.gov.uk/articles/tenancy-deposit-scheme-information-tenants", "within 28 days")} of getting it. They have 35 days to give you the details.</li>
</ul>
<p>Lodgers and people in some student halls usually aren’t covered, so ask how your deposit is kept.</p>
<p>Shelter explains ${link("https://england.shelter.org.uk/housing_advice/tenancy_deposits/how_to_get_your_deposit_back/evidence_deposit_dispute", "what evidence helps in a deposit dispute")}.</p>`,
  checked: true,
};

const NIGERIA: Copy = {
  ...GENERAL,
  name: "Nigeria",
  lead: "Do this the day you collect the keys, before your load comes in. If the landlord later wants to take repairs out of your caution fee for something you met there, you’ll have the photo.",
  before: [
    "Go in the daytime and open all the windows. If there’s no light, use your phone’s torch.",
    "For each mark, take one photo from across the room and one close up. The first shows where it is, the second shows what it is.",
    "Put a coin or a key next to small marks, so their size is clear.",
    "If something’s bad, film it. Turn on every tap, flush the toilet, and try the lights and sockets when there’s power.",
    "If the landlord promised to fix or paint something before you move in, snap it as it is now.",
  ],
  rooms: [
    { name: "Every room", note: "Start with one photo from each corner, then go close on every mark.", items: ["All four walls, the floor and the ceiling, including any POP", "Cracks, nail holes and peeling paint", "Damp rising up the walls, and brown patches from a leaking roof", "Cracked or loose floor tiles", "Windows, mosquito nets and burglary proof", "Sockets, switches and light fittings", "Ceiling fans and ACs, including the outdoor units", "Doors, locks and handles"] },
    { name: "Entrance and parlour", items: ["Front door and the iron protector, inside and out", "Every lock, with its key in it", "Curtain rails", "TV bracket and any holes it left"] },
    { name: "Kitchen", items: ["Cabinets, inside and out, and their hinges", "Worktop, for burns, cuts and chips", "Sink and taps, and the pipes underneath", "Wall tiles", "Extractor fan", "Any cooker, and where the gas pipe comes in"] },
    { name: "Bedrooms", items: ["Wardrobes, inside and out", "The wall behind the wardrobe or bed, for damp", "Any furniture that came with the place"] },
    { name: "Toilet and bathroom", items: ["WC, the seat, and whether it flushes", "Wash basin, bath or shower tray, for chips and cracks", "Taps, shower and water heater", "Floor drain, for blockage", "Tiles and the lines between them"] },
    { name: "Light and water", items: ["Prepaid meter, with its number and the units left", "Any debt showing on the meter or on an old bill", "Changeover switch and fuse box", "Water tank, borehole pump and pumping machine", "Any generator, inverter or solar that came with the place"] },
    { name: "Keys and compound", items: ["Every key you were given, laid out together", "Gate, fence and gate remote", "Parking space, and where the generator goes", "Gutters and drains, and any flood marks on the wall", "Balcony and outside walls"] },
  ],
  forgotten: "Under the kitchen sink, inside the wardrobes, the ceiling corners, the outdoor AC units, and the debt on the meter. They’re easy to miss when you’re busy moving in, and easy to remember when it’s time to refund your money.",
  sameDay: [
    "Send the photos to your landlord, agent or caretaker on WhatsApp, and by email if they have one. Say when you took them and list the worst marks. Now they’ve seen them too, and the message has a date on it.",
    "On WhatsApp, send them as documents. Sent the normal way, photos lose quality and the date saved inside them.",
    "Keep the original photos on your phone or in your cloud storage.",
    "If something needs fixing, put it in a message, even if you’ve already told the caretaker.",
  ],
  card: "Add your photos room by room and get one PDF to send your landlord or agent. When you’re packing out, take them again and each one sits beside its match. Your photos stay on your device, there’s no account, and the draft is free.",
  deposit: "If your landlord won’t refund your caution fee",
  steps: [
    ["Ask for the reasons in writing.", "A WhatsApp message is fine. You want to know what each amount is for, and to see the receipts or quotes."],
    ["Send your photos of the same spot.", "Put the day you moved in and the day you packed out side by side, with the dates."],
    ["Remember wear and tear.", "Paint that has faded over three years of normal living isn’t damage. Say how long you lived there."],
    ["Agree what you can.", "You can accept one repair and refuse another."],
    ["Take it to mediation.", "If you still can’t agree, someone neutral can help you settle it before anyone goes to court."],
  ],
  rules: `<h2>Before you pay a caution fee</h2>
<ul class="plain">
<li>Get a receipt that says “caution fee”, separate from the rent, agency and agreement fees.</li>
<li>Make sure your agreement says how much it is, what can be taken out of it, and when you’ll get it back. Your landlord usually holds the money, so what’s written there matters a lot.</li>
</ul>
<h2>Where to get help</h2>
<ul class="plain">
<li><b>In Lagos:</b> the state’s ${link("https://lagosstatemoj.org/cmc/", "Citizens’ Mediation Bureau")} settles disputes between landlords and tenants. It’s free, and both sides have to be willing.</li>
<li><b>In other states:</b> ask your state’s Ministry of Justice if it has a mediation centre or a citizens’ rights office.</li>
</ul>
<p>Lagos lawmakers passed a new tenancy bill in December 2026. When we checked, the governor hadn’t signed it, so ask which law applies to you now.</p>`,
  late: "Take the photos today. They won’t prove what the place looked like the day you moved in, but they show what was there before the rest of your stay. Leave the dates as they are, and tell your landlord or agent what you found.",
  checked: true,
};

const AMERICAN: Copy = {
  ...GENERAL,
  lead: "Do this the day you get the keys, before your boxes cover the floor. If your landlord later blames you for something that was already there, you’ll have the photo.",
  before: [
    "Open the blinds and turn on every light.",
    "For each mark, take one photo from across the room and one close up. The first shows where it is, the second shows what it is.",
    "Put a coin or a key next to small marks, so their size is clear.",
    "If something’s broken, film it. A photo can’t show a faucet that drips.",
    "Were you given a move-in checklist? Compare it with the rooms, and write in anything it missed before you sign it.",
  ],
  rooms: [
    { name: "Every room", note: "Start with one photo from each corner, then go close on every mark.", items: ["All four walls, the ceiling and the floor", "Marks, nail holes, cracks and peeling paint", "Water stains or mold, especially in corners and behind furniture", "Windows, screens, locks and sills", "Blinds and curtain rods", "Carpet stains, burns, and scratches on hardwood", "Outlets, switches and light fixtures", "Ceiling fans, vents and AC units", "Both sides of the door"] },
    { name: "Entry and living room", items: ["Front door, inside and out", "Locks, mailbox and intercom", "Scuffs along the walls and baseboards", "Any furniture that came with the place"] },
    { name: "Kitchen", items: ["Inside the oven, and the stovetop", "Range hood and microwave", "Inside the refrigerator and freezer, including the seals", "Dishwasher, inside", "Countertops, for burns, cuts and chips", "Inside the cabinets and under the sink", "Sink, faucet and garbage disposal"] },
    { name: "Bedrooms", items: ["Inside the closets, including shelves and rods", "Closet doors and their tracks", "The wall behind where the bed goes"] },
    { name: "Bathroom", items: ["Caulk around the tub and shower", "Tile and grout", "Faucets and shower head", "Toilet, inside and around the base", "Chips in the tub or sink", "The exhaust fan"] },
    { name: "Laundry, keys and alarms", items: ["Washer and dryer, inside, and the lint trap", "Water heater and thermostat", "Any meters, with the numbers readable", "Every key, fob and garage remote, laid out together", "Smoke and carbon monoxide detectors"] },
    { name: "Outside", note: "If you have any.", items: ["Yard, patio or balcony", "Garage, driveway or parking spot", "Fences and outside walls"] },
  ],
  forgotten: "Inside the oven, the closet shelves, under the kitchen sink, the caulk around the tub, and the tops of the doors. They’re easy to miss on day one and easy to spot at the move-out inspection.",
  deposit: "If your landlord wants to keep your security deposit",
  steps: [
    ["Ask for an itemized list in writing.", "You want to know what each amount is for, and to see receipts or estimates."],
    ["Send your photos of the same spot.", "Put move-in and move-out side by side, with the dates."],
    ["Remember normal wear and tear.", "Carpet that has worn thin over three years of normal use isn’t damage. Say how long you lived there."],
    ["Agree on what you can.", "You can accept one charge and dispute another."],
    ["Think about small claims court.", "It’s made for disputes like this, and people often go without a lawyer."],
  ],
};

const USA: Copy = {
  ...AMERICAN,
  name: "the US",
  rules: `<h2>Know your state’s deadline</h2>
<p>There’s no single rule for the whole country. Each state decides how long a landlord has to return your deposit, usually somewhere between 14 and 60 days after you move out. Many also make them send you a list of what they took out.</p>
<ul class="plain">
<li>Give your landlord your new address in writing when you leave, so the money has somewhere to go.</li>
<li>USA.gov can help you ${link("https://www.usa.gov/tenant-rights", "find your state’s tenant rights")} and who to call.</li>
</ul>`,
  checked: true,
};

const COPY: Record<string, Copy> = { GB: UK, NG: NIGERIA, US: USA, CA: AMERICAN };
const PATH = "/move-in-checklist";

const list = (items: string[]) => items.map((item) => `<li>${item}</li>`).join("\n");
const room = ({ name, note, items }: Room) => `<section>
<h3>${name}</h3>${note ? `\n<p>${note}</p>` : ""}
<ul>
${items.map((item) => `<li><label><input type="checkbox" /><span>${item}</span></label></li>`).join("\n")}
</ul>
</section>`;

export const checklist = (country = "") => {
  const c = COPY[country] ?? GENERAL;
  const others = Object.entries(COPY).filter(([, other]) => other.name && other !== c);
  const links = others.map(([code, other]) => link(`${PATH}?country=${code}`, other.name!));
  return {
    title: `Move-in photo checklist for renters${c.name ? ` in ${c.name}` : ""}`,
    main: `<h1>What to snap when you move in</h1>
<p class="lead">${c.lead}</p>
<h2>Before you start</h2>
<ul class="plain">
${list(c.before)}
</ul>
<h2>The checklist</h2>
<div class="checklist">
${c.rooms.map(room).join("\n")}
</div>
<h2>The ones people forget</h2>
<p>${c.forgotten}</p>
<h2>The same day</h2>
<ul class="plain">
${list(c.sameDay)}
</ul>
<aside class="card">
<h2>Or let us put it together</h2>
<p>${c.card}</p>
<a class="button primary cta" href="/welcome">See how it works</a>
</aside>
<h2>${c.deposit}</h2>
<ol class="plain">
${list(c.steps.map(([what, how]) => `<b>${what}</b> ${how}`))}
</ol>
${c.rules}
<h2>Already moved in?</h2>
<p>${c.late}</p>
<p class="hint">This is general information, not legal advice.${c.checked ? " Rules checked in December 2026." : ""}</p>
<p class="hint elsewhere">Renting somewhere else? See this page for ${links.slice(0, -1).join(", ")} or ${links.at(-1)}.</p>`,
  };
};

// ?country= picks a page on purpose, so it can be linked to and found by search engines
export const chosenCountry = (url: string) => {
  const code = new URL(url).searchParams.get("country")?.toUpperCase() ?? "";
  return COPY[code]?.name ? code : "";
};
