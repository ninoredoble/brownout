// What the neighbourhood group chat says. Residents are invented.
import type { PlaceId } from './city.ts';

export type Message = readonly [who: string, text: string];

export const CHAT = {
  start: [
    ['Tita Baby', 'Good afternoon neighbours. Please, no surprises tonight.'],
    ['Mang Ben', 'Init kaayo! Even my electric fan is sweating.'],
    ['Teacher Liza', 'Last period. The ceiling fans are working overtime.'],
    ['Kuya Dodong', 'Videoke tonight. I have been practising.'],
  ],
  warm: [
    ['Lineman Rey', 'That wire is drooping. Wires should not droop.'],
    ['Aling Cora', 'Why is the cable over the road doing a little dip?'],
    ['Jun-jun', 'The wire is glowing. Is it supposed to glow?'],
    ['Lineman Rey', 'I can hear it humming from here. Do something kind for it.'],
  ],
  trip: [
    ['Lineman Rey', 'There goes a line. Give it a while to cool.'],
    ['Aling Cora', 'PAK! Something sparked. Not my frying pan this time.'],
    ['Mang Ben', 'Big spark. The dogs have opinions.'],
    ['Jun-jun', 'Fireworks! Wait. Those were not fireworks.'],
  ],
  cut: [
    ['Lineman Rey', 'Switch open. The power will find another way.'],
    ['Mang Ben', 'Someone pulled a switch. Bold.'],
    ['Aling Cora', 'Line is off. Watch where it goes now.'],
    ['Jun-jun', 'Click! Can I do the next one?'],
  ],
  close: [
    ['Lineman Rey', 'Switch closed. Line is back in service.'],
    ['Mang Ben', 'Wire is back. Be gentle with it.'],
    ['Aling Cora', 'Reconnected. Nobody touch anything.'],
    ['Jun-jun', 'Clunk! That was a good one.'],
  ],
  rest: [
    ['Tita Baby', 'Resting for the good of the city. Candles are out.'],
    ['Kap Nestor', 'We volunteered. Somebody remember this at fiesta.'],
    ['Lola Pacing', 'No power, no problem. I have a hand fan.'],
    ['Kuya Dodong', 'Fine. I will sing without the machine. You asked for it.'],
  ],
  wake: [
    ['Tita Baby', 'We are back! Phones to the chargers, everyone.'],
    ['Kap Nestor', 'Power restored. Thank you for your patience, mostly.'],
    ['Lola Pacing', 'The fan is turning. I forgive you all.'],
    ['Kuya Dodong', 'Mic check. Mic check. We are so back.'],
  ],
  back: [
    ['Tita Baby', 'Naa nay kuryente! Who screamed? It was me.'],
    ['Mang Ben', 'Power is back. The ref is humming again.'],
    ['Aling Cora', 'Back! Everybody save your battery anyway.'],
    ['Jun-jun', 'Yehey! My cartoons!'],
  ],
} as const satisfies Record<string, readonly Message[]>;

export const DARK: Record<PlaceId, readonly Message[]> = {
  palengke: [
    ['Aling Cora', 'The fish are looking at me. I am looking for ice.'],
    ['Mang Ben', 'Hala, napalong! Selling vegetables by flashlight now.'],
    ['Aling Cora', 'Freezer is off. Discount on everything, starting now.'],
    ['Tindero Jo', 'I cannot see the weighing scale. Trust me na lang.'],
  ],
  ospital: [
    ['Nurse Marivic', 'Generator is on. Hurry please.'],
    ['Nurse Marivic', 'We are working by flashlight. This is not a drill.'],
    ['Doc Ramon', 'The hospital is dark. Anything else can wait.'],
    ['Nurse Marivic', 'Please. The wards need that power back.'],
  ],
  eskwela: [
    ['Teacher Liza', 'Night class is now a storytelling session.'],
    ['Teacher Liza', 'The fans stopped. Morale has also stopped.'],
    ['Jun-jun', 'No lights. Does this cancel the homework?'],
    ['Guard Manny', 'Cannot find the flagpole. Found it. With my forehead.'],
  ],
  yelo: [
    ['Yelo Plant', 'The ice is now water. Happy to discuss.'],
    ['Yelo Plant', 'Tomorrow we are selling very cold soup.'],
    ['Yelo Plant', 'Freezers off. The blocks are sweating. So are we.'],
    ['Yelo Plant', 'Anyone need water? Suddenly we have plenty.'],
  ],
  videoke: [
    ['Kuya Dodong', 'I was at the high note. THE high note.'],
    ['Ate Shirley', 'Cut off mid-chorus. I was doing so well.'],
    ['Kuya Dodong', 'The machine is off. The neighbours look relieved.'],
    ['Ate Shirley', 'Singing a cappella now. Nobody can stop us.'],
  ],
  bahay: [
    ['Tita Baby', 'My rice cooker is at 80%. Nobody breathe.'],
    ['Lola Pacing', 'The rice is half cooked. So is my patience.'],
    ['Tatay Ronnie', 'Dinner by candlelight. Very romantic. Very hot.'],
    ['Tita Baby', 'Brownout na pud! Who has matches? Not the kids.'],
  ],
  subdivision: [
    ['Kap Nestor', 'Air-con is off. I am now one with the floor.'],
    ['Mrs. Uy', 'The gate will not open. We live here now, outside.'],
    ['Kap Nestor', 'Everybody out on the porch. Bring your own fan.'],
    ['Mrs. Uy', 'Is it just us? It is never just us.'],
  ],
  baybay: [
    ['Manong Edgar', 'Grilling in the dark. Some things are extra crispy.'],
    ['Resort Desk', 'Dear guests, the darkness is complimentary.'],
    ['Manong Edgar', 'String lights off. At least the stars showed up.'],
    ['Resort Desk', 'The pool pump has stopped. The frogs are delighted.'],
  ],
};
