export type Choice = { key: string; text: string };
export type QuizQuestion = { prompt: string; choices: Choice[] };

const TF = (a = "True", b = "False"): Choice[] => [
  { key: "A", text: a },
  { key: "B", text: b },
];

export const QUIZZES: Record<number, QuizQuestion[]> = {
  1: [
    {
      prompt: "Under New York State law, sexual harassment is unlawful only if it is severe or pervasive.",
      choices: TF(),
    },
    {
      prompt: "Sexual harassment is a form of:",
      choices: [
        { key: "A", text: "Workplace bullying that is only against practice policy" },
        { key: "B", text: "Discrimination based on sex/gender that is unlawful under federal, NYS, and NYC law" },
        { key: "C", text: "A crime in all cases" },
        { key: "D", text: "A matter only for HR, not the law" },
      ],
    },
    {
      prompt: "Which of these can be sexual harassment? (Choose the best answer.)",
      choices: [
        { key: "A", text: "Sexual memes posted in a staff group chat" },
        { key: "B", text: "A supervisor offering a better schedule in exchange for a date" },
        { key: "C", text: "Repeated comments about a coworker's body" },
        { key: "D", text: "All of the above" },
      ],
    },
    {
      prompt: "A patient repeatedly makes sexual comments to an MA. The practice:",
      choices: [
        { key: "A", text: "Has no responsibility because the patient is not an employee" },
        { key: "B", text: "Must act when it knows or should know about harassment by non-employees" },
        { key: "C", text: "Can only ask the MA to ignore it" },
        { key: "D", text: "Must immediately discharge the patient" },
      ],
    },
    {
      prompt: "Which is an example of retaliation?",
      choices: [
        { key: "A", text: "Moving the employee who complained to a less convenient site" },
        { key: "B", text: "Investigating the complaint confidentially" },
        { key: "C", text: "Telling the employee the outcome of the investigation" },
        { key: "D", text: "Offering the employee who complained a schedule change they requested" },
      ],
    },
    {
      prompt: "Retaliation is unlawful only if the harassment complaint is proven true.",
      choices: TF(),
    },
    {
      prompt: "Which is a recommended bystander intervention method?",
      choices: [
        { key: "A", text: "Post a video of the incident on social media" },
        { key: "B", text: "Interrupt by engaging the person being harassed (\"Can you help me in Room 3?\")" },
        { key: "C", text: "Wait to see if it happens again before doing anything" },
        { key: "D", text: "Confront the harasser even if it is unsafe" },
      ],
    },
    {
      prompt: "A supervisor learns about harassment but the employee asks her to keep it secret. The supervisor should:",
      choices: [
        { key: "A", text: "Keep it secret as asked" },
        { key: "B", text: "Investigate on her own" },
        { key: "C", text: "Report it to the complaint contact or Practice Manager and explain it will be kept as confidential as possible" },
        { key: "D", text: "Tell the accused employee to stop and do nothing else" },
      ],
    },
    {
      prompt: "How long do you generally have to file a sexual harassment complaint with the NYS Division of Human Rights?",
      choices: [
        { key: "A", text: "30 days" },
        { key: "B", text: "180 days" },
        { key: "C", text: "300 days" },
        { key: "D", text: "3 years" },
      ],
    },
    {
      prompt: "Which agency enforces the federal law (Title VII) against sexual harassment?",
      choices: [
        { key: "A", text: "NYC Commission on Human Rights" },
        { key: "B", text: "NYS Department of Health" },
        { key: "C", text: "U.S. Equal Employment Opportunity Commission (EEOC)" },
        { key: "D", text: "OSHA" },
      ],
    },
    {
      prompt: "Must you use the practice's internal complaint process before going to an outside agency?",
      choices: [
        { key: "A", text: "Yes, always" },
        { key: "B", text: "No, you may go to an outside agency or court at any time" },
        { key: "C", text: "Only if your supervisor agrees" },
        { key: "D", text: "Only for NYC complaints" },
      ],
    },
    {
      prompt: "Harassment that happens in texts or at an off-site holiday party:",
      choices: [
        { key: "A", text: "Is never covered because it is outside the office" },
        { key: "B", text: "Can be workplace harassment if it affects the work environment" },
        { key: "C", text: "Only counts if a manager was present" },
        { key: "D", text: "Only counts under federal law" },
      ],
    },
  ],
  2: [
    {
      prompt: "Which of these is PHI?",
      choices: [
        { key: "A", text: "A patient's name and appointment time on the schedule" },
        { key: "B", text: "A blank intake form" },
        { key: "C", text: "The practice's office hours" },
        { key: "D", text: "A coworker's personal phone number" },
      ],
    },
    {
      prompt: "The minimum necessary standard means:",
      choices: [
        { key: "A", text: "Never share PHI with anyone" },
        { key: "B", text: "Use, share, or request only the PHI needed for the task" },
        { key: "C", text: "Always send the full chart to be safe" },
        { key: "D", text: "Only physicians may view PHI" },
      ],
    },
    {
      prompt: "You are curious about a coworker's recent visit. Looking at her chart in eCW, without sharing what you see, is:",
      choices: [
        { key: "A", text: "Allowed because you didn't share it" },
        { key: "B", text: "Allowed if she is a friend" },
        { key: "C", text: "A HIPAA violation, and eCW logs the access" },
        { key: "D", text: "Allowed for front desk staff" },
      ],
    },
    {
      prompt: "A coworker asks to use your eCW login because hers is locked. You should:",
      choices: [
        { key: "A", text: "Let her use it for a few minutes" },
        { key: "B", text: "Log in for her and stay nearby" },
        { key: "C", text: "Refuse and direct her to the Security Officer/IT to reset her account" },
        { key: "D", text: "Write down your password for her" },
      ],
    },
    {
      prompt: "Which is the safest voicemail for a patient?",
      choices: [
        { key: "A", text: "\"Your biopsy results are ready; it's benign.\"" },
        { key: "B", text: "\"This is Ana from Manhattan Medical Arts; please call us back at our office number.\"" },
        { key: "C", text: "\"Your prescription for sertraline is ready.\"" },
        { key: "D", text: "\"Your HIV test came back; please call.\"" },
      ],
    },
    {
      prompt: "An email says your eCW password expires in 1 hour and asks you to click a link to keep access. You should:",
      choices: [
        { key: "A", text: "Click the link quickly" },
        { key: "B", text: "Forward it to coworkers to warn them" },
        { key: "C", text: "Not click it; report it to the phishing contact" },
        { key: "D", text: "Reply asking if it's real" },
      ],
    },
    {
      prompt: "You realize you handed an after-visit summary to the wrong patient. What should you do first?",
      choices: [
        { key: "A", text: "Nothing, it was an accident" },
        { key: "B", text: "Report it the same day to the Privacy Officer" },
        { key: "C", text: "Call the patient's insurer" },
        { key: "D", text: "Delete the visit in eCW" },
      ],
    },
    {
      prompt: "How long does the practice have, at most, to notify patients after discovering a breach of their PHI?",
      choices: [
        { key: "A", text: "10 days" },
        { key: "B", text: "30 days" },
        { key: "C", text: "60 calendar days (without unreasonable delay)" },
        { key: "D", text: "1 year" },
      ],
    },
    {
      prompt: "A patient asks for a copy of her records. Generally, the practice must act on the request within:",
      choices: [
        { key: "A", text: "30 days (with one possible 30-day extension)" },
        { key: "B", text: "90 days" },
        { key: "C", text: "6 months" },
        { key: "D", text: "Whenever convenient" },
      ],
    },
    {
      prompt: "Which password practice is best?",
      choices: [
        { key: "A", text: "Using the same password for eCW and personal email" },
        { key: "B", text: "A long, unique passphrase with MFA, never shared" },
        { key: "C", text: "A sticky note under the keyboard" },
        { key: "D", text: "Sharing with your supervisor in case you're out" },
      ],
    },
  ],
  3: [
    {
      prompt: "Which bloodborne disease has a vaccine that the practice must offer free to exposed employees?",
      choices: [
        { key: "A", text: "HIV" },
        { key: "B", text: "Hepatitis C" },
        { key: "C", text: "Hepatitis B" },
        { key: "D", text: "All three" },
      ],
    },
    {
      prompt: "What is the most common way bloodborne pathogens are spread at work?",
      choices: [
        { key: "A", text: "Shaking hands" },
        { key: "B", text: "Needlesticks and cuts from contaminated sharps" },
        { key: "C", text: "Sharing a phone" },
        { key: "D", text: "Breathing the same air" },
      ],
    },
    {
      prompt: "After giving a fingerstick, the safest practice is to:",
      choices: [
        { key: "A", text: "Recap the lancet with two hands" },
        { key: "B", text: "Activate the safety feature and put it in the sharps container immediately" },
        { key: "C", text: "Place it on the counter to dispose of later" },
        { key: "D", text: "Hand it to a coworker" },
      ],
    },
    {
      prompt: "When should a sharps container be closed and replaced?",
      choices: [
        { key: "A", text: "When it is completely full" },
        { key: "B", text: "When it reaches the fill line (about three-quarters full)" },
        { key: "C", text: "Once a month regardless of contents" },
        { key: "D", text: "Only when it starts leaking" },
      ],
    },
    {
      prompt: "Which PPE is most appropriate when irrigating a wound where splashing is likely?",
      choices: [
        { key: "A", text: "Gloves only" },
        { key: "B", text: "Gloves, gown, and a face shield or mask with eye protection" },
        { key: "C", text: "A lab coat only" },
        { key: "D", text: "No PPE is needed" },
      ],
    },
    {
      prompt: "If you decline the hepatitis B vaccine now, can you get it later for free?",
      choices: [
        { key: "A", text: "No, declining is permanent" },
        { key: "B", text: "Yes, if you are still exposed at work and you request it" },
        { key: "C", text: "Only if you pay half" },
        { key: "D", text: "Only after an exposure incident" },
      ],
    },
    {
      prompt: "You get a needlestick from a used needle. What is your FIRST step?",
      choices: [
        { key: "A", text: "Finish the patient visit, then report at the end of the day" },
        { key: "B", text: "Wash the area with soap and water" },
        { key: "C", text: "Squeeze the wound and apply bleach" },
        { key: "D", text: "Call the patient's insurer" },
      ],
    },
    {
      prompt: "Post-exposure evaluation and follow-up is:",
      choices: [
        { key: "A", text: "Paid for by the employee" },
        { key: "B", text: "Provided confidentially at no cost to the employee" },
        { key: "C", text: "Only offered if the source patient tests positive" },
        { key: "D", text: "Optional for the employer" },
      ],
    },
    {
      prompt: "A fluorescent orange or orange-red label with the biohazard symbol, or a red bag, means:",
      choices: [
        { key: "A", text: "The item contains chemicals" },
        { key: "B", text: "The item contains blood, OPIM, or regulated waste" },
        { key: "C", text: "The item is clean and ready to use" },
        { key: "D", text: "The item is recyclable" },
      ],
    },
    {
      prompt: "Which is NOT allowed in areas where exposure is possible?",
      choices: [
        { key: "A", text: "Washing hands" },
        { key: "B", text: "Eating, drinking, or applying lip balm" },
        { key: "C", text: "Wearing gloves" },
        { key: "D", text: "Using a sharps container" },
      ],
    },
    {
      prompt: "OSHA requires that bloodborne pathogens training include:",
      choices: [
        { key: "A", text: "A video only" },
        { key: "B", text: "An opportunity for live questions and answers with a knowledgeable trainer" },
        { key: "C", text: "A written test only" },
        { key: "D", text: "Nothing beyond a signature" },
      ],
    },
  ],
  4: [
    {
      prompt: "Where can you find the hazards, PPE, and first aid for a chemical?",
      choices: [
        { key: "A", text: "Only from the manufacturer's website" },
        { key: "B", text: "On the label and in the Safety Data Sheet (SDS)" },
        { key: "C", text: "Only from your supervisor" },
        { key: "D", text: "On the shipping invoice" },
      ],
    },
    {
      prompt: "Which signal word indicates the MORE severe hazard?",
      choices: [
        { key: "A", text: "Caution" },
        { key: "B", text: "Warning" },
        { key: "C", text: "Danger" },
        { key: "D", text: "Notice" },
      ],
    },
    {
      prompt: "Which SDS section tells you what PPE to wear?",
      choices: [
        { key: "A", text: "Section 2" },
        { key: "B", text: "Section 4" },
        { key: "C", text: "Section 8" },
        { key: "D", text: "Section 16" },
      ],
    },
    {
      prompt: "Which SDS section covers first aid?",
      choices: [
        { key: "A", text: "Section 1" },
        { key: "B", text: "Section 4" },
        { key: "C", text: "Section 9" },
        { key: "D", text: "Section 13" },
      ],
    },
    {
      prompt: "The flame pictogram means the chemical is:",
      choices: [
        { key: "A", text: "Flammable" },
        { key: "B", text: "Corrosive" },
        { key: "C", text: "A cancer hazard" },
        { key: "D", text: "Under pressure" },
      ],
    },
    {
      prompt: "You pour diluted disinfectant into a spray bottle that coworkers will use tomorrow. You must:",
      choices: [
        { key: "A", text: "Leave it unlabeled because everyone knows what it is" },
        { key: "B", text: "Label it with the product name and hazard information" },
        { key: "C", text: "Write \"cleaner\" only" },
        { key: "D", text: "Use an empty water bottle" },
      ],
    },
    {
      prompt: "What should you NEVER do with bleach?",
      choices: [
        { key: "A", text: "Wear gloves" },
        { key: "B", text: "Mix it with ammonia-based cleaners" },
        { key: "C", text: "Read the label" },
        { key: "D", text: "Store it closed" },
      ],
    },
    {
      prompt: "Chemical splashes into your eye. First, you should:",
      choices: [
        { key: "A", text: "Rub your eye" },
        { key: "B", text: "Flush with water at the eyewash or sink for at least 15 minutes (or as the SDS says)" },
        { key: "C", text: "Wait to see if it hurts" },
        { key: "D", text: "Apply ointment" },
      ],
    },
    {
      prompt: "When must the practice train you on chemical hazards?",
      choices: [
        { key: "A", text: "Only every 5 years" },
        { key: "B", text: "At initial assignment and when a new hazard is introduced" },
        { key: "C", text: "Only after an accident" },
        { key: "D", text: "Never, if you read the labels" },
      ],
    },
    {
      prompt: "Formalin specimen containers contain formaldehyde, which is:",
      choices: [
        { key: "A", text: "Harmless" },
        { key: "B", text: "A cancer hazard and sensitizer; keep lids closed and use gloves and eye protection" },
        { key: "C", text: "Only a fire hazard" },
        { key: "D", text: "Safe to smell to confirm the contents" },
      ],
    },
  ],
  5: [
    {
      prompt: "Which best describes fraud?",
      choices: [
        { key: "A", text: "An honest coding mistake" },
        { key: "B", text: "Knowingly and willfully obtaining payment by false pretenses" },
        { key: "C", text: "Ordering a test the patient needed" },
        { key: "D", text: "Using an EPA-registered disinfectant" },
      ],
    },
    {
      prompt: "Under the False Claims Act, \"knowingly\" includes:",
      choices: [
        { key: "A", text: "Only actual knowledge" },
        { key: "B", text: "Actual knowledge, deliberate ignorance, and reckless disregard" },
        { key: "C", text: "Only written admissions" },
        { key: "D", text: "Only intent to defraud" },
      ],
    },
    {
      prompt: "A lab offers the practice free monthly lunches tied to its order volume. This raises concerns under the:",
      choices: [
        { key: "A", text: "Anti-Kickback Statute" },
        { key: "B", text: "HIPAA Privacy Rule" },
        { key: "C", text: "OSHA HazCom Standard" },
        { key: "D", text: "Fair Labor Standards Act" },
      ],
    },
    {
      prompt: "The Stark Law:",
      choices: [
        { key: "A", text: "Requires proof of intent" },
        { key: "B", text: "Is strict liability and restricts physician referrals for designated health services to entities with which the physician has a financial relationship" },
        { key: "C", text: "Applies only to Medicaid" },
        { key: "D", text: "Covers only cash gifts" },
      ],
    },
    {
      prompt: "Why does the practice check the OIG LEIE, OMIG Exclusion List, and SAM.gov monthly?",
      choices: [
        { key: "A", text: "For marketing" },
        { key: "B", text: "Federal and state programs will not pay for services furnished by excluded persons, and employing them can lead to penalties" },
        { key: "C", text: "To check credit scores" },
        { key: "D", text: "It is optional and pointless" },
      ],
    },
    {
      prompt: "A provider asks you to copy last visit's exam into today's note without changes, though today's exam was different. You should:",
      choices: [
        { key: "A", text: "Do it, since it saves time" },
        { key: "B", text: "Decline and document only what was actually done; raise the concern with the Compliance Officer if needed" },
        { key: "C", text: "Copy it but lower the code" },
        { key: "D", text: "Delete the old note" },
      ],
    },
    {
      prompt: "Routinely waiving copays for all patients to attract new patients:",
      choices: [
        { key: "A", text: "Is always fine" },
        { key: "B", text: "Can violate federal fraud and abuse laws (beneficiary inducement, AKS, false claims)" },
        { key: "C", text: "Is required by Medicare" },
        { key: "D", text: "Only matters for private insurance" },
      ],
    },
    {
      prompt: "Once the practice identifies a Medicare or Medicaid overpayment, it must generally report and return it within:",
      choices: [
        { key: "A", text: "10 days" },
        { key: "B", text: "60 days" },
        { key: "C", text: "1 year" },
        { key: "D", text: "Never" },
      ],
    },
    {
      prompt: "Which is a correct way to report a suspected fraud concern?",
      choices: [
        { key: "A", text: "Post about it on social media" },
        { key: "B", text: "Tell the Compliance Officer, use the anonymous reporting method, or call the HHS-OIG or OMIG hotline" },
        { key: "C", text: "Keep quiet unless you have proof" },
        { key: "D", text: "Confront the provider in front of patients" },
      ],
    },
    {
      prompt: "If you report a compliance concern in good faith, the practice:",
      choices: [
        { key: "A", text: "May reduce your hours" },
        { key: "B", text: "Is prohibited from retaliating against you" },
        { key: "C", text: "Will require you to prove it" },
        { key: "D", text: "Will share your name with everyone" },
      ],
    },
  ],
  6: [
    {
      prompt: "What does RACE stand for?",
      choices: [
        { key: "A", text: "Run, Alert, Call, Exit" },
        { key: "B", text: "Rescue, Alarm, Confine, Extinguish/Evacuate" },
        { key: "C", text: "React, Assess, Contain, Escape" },
        { key: "D", text: "Remove, Activate, Close, Exit" },
      ],
    },
    {
      prompt: "In PASS, the first step is to:",
      choices: [
        { key: "A", text: "Point at the top of the flames" },
        { key: "B", text: "Pull the pin" },
        { key: "C", text: "Press the alarm" },
        { key: "D", text: "Push the extinguisher away" },
      ],
    },
    {
      prompt: "Where should you aim a fire extinguisher?",
      choices: [
        { key: "A", text: "At the top of the flames" },
        { key: "B", text: "At the base of the fire" },
        { key: "C", text: "At the smoke" },
        { key: "D", text: "At the ceiling" },
      ],
    },
    {
      prompt: "During a fire alarm in our NYC office building you should:",
      choices: [
        { key: "A", text: "Take the elevator to save time" },
        { key: "B", text: "Use the stairs and follow the building Fire Safety/EAP Director's instructions" },
        { key: "C", text: "Stay at your desk until you see smoke" },
        { key: "D", text: "Go back for your belongings" },
      ],
    },
    {
      prompt: "A patient collapses in the waiting room and isn't breathing normally. Which is correct?",
      choices: [
        { key: "A", text: "Wait to see if they wake up" },
        { key: "B", text: "Call 911, alert clinical staff, and get the AED" },
        { key: "C", text: "Move them outside" },
        { key: "D", text: "Give them water" },
      ],
    },
    {
      prompt: "Signs of an opioid overdose include:",
      choices: [
        { key: "A", text: "Dilated pupils and fast breathing" },
        { key: "B", text: "Unresponsiveness, slow or no breathing, pinpoint pupils, blue lips" },
        { key: "C", text: "Sneezing and itchy eyes" },
        { key: "D", text: "High fever only" },
      ],
    },
    {
      prompt: "In an active threat situation, the recommended order of responses is:",
      choices: [
        { key: "A", text: "Fight, Hide, Run" },
        { key: "B", text: "Hide, Run, Fight" },
        { key: "C", text: "Run, Hide, Fight" },
        { key: "D", text: "Call, Wait, Run" },
      ],
    },
    {
      prompt: "When police arrive at an active threat, you should:",
      choices: [
        { key: "A", text: "Run toward them" },
        { key: "B", text: "Keep your hands empty and visible and follow commands" },
        { key: "C", text: "Point to the attacker while holding your phone" },
        { key: "D", text: "Ask them for help with patients first" },
      ],
    },
    {
      prompt: "The NY HERO Act airborne infectious disease plan is activated:",
      choices: [
        { key: "A", text: "Every flu season automatically" },
        { key: "B", text: "When the NYS Commissioner of Health designates a highly contagious airborne disease posing a serious public health risk" },
        { key: "C", text: "Only if an employee requests it" },
        { key: "D", text: "Never; it is a poster only" },
      ],
    },
    {
      prompt: "Under the HERO Act, an employee who reports concerns about the plan:",
      choices: [
        { key: "A", text: "May be disciplined" },
        { key: "B", text: "Is protected from retaliation" },
        { key: "C", text: "Must resign" },
        { key: "D", text: "Must pay a fine" },
      ],
    },
  ],
  7: [
    {
      prompt: "Which of these counts as workplace violence?",
      choices: [
        { key: "A", text: "Only physical assaults that cause injury" },
        { key: "B", text: "Threats, intimidation, verbal abuse, and physical assault" },
        { key: "C", text: "Only incidents involving weapons" },
        { key: "D", text: "Only incidents between coworkers" },
      ],
    },
    {
      prompt: "Which is an early warning sign of escalation?",
      choices: [
        { key: "A", text: "Calm conversation" },
        { key: "B", text: "Pacing, raised voice, staring, and clenched fists" },
        { key: "C", text: "Reading a magazine" },
        { key: "D", text: "Asking a billing question politely" },
      ],
    },
    {
      prompt: "Which phrase is most likely to help de-escalate?",
      choices: [
        { key: "A", text: "\"Calm down!\"" },
        { key: "B", text: "\"That's our policy, nothing I can do.\"" },
        { key: "C", text: "\"I can see you're frustrated. Let me see what I can do right now.\"" },
        { key: "D", text: "\"If you keep yelling, I'll call the police.\"" },
      ],
    },
    {
      prompt: "When talking with an agitated person you should:",
      choices: [
        { key: "A", text: "Stand very close to show confidence" },
        { key: "B", text: "Keep a clear path to the exit and stay at least two arm-lengths away" },
        { key: "C", text: "Block the doorway" },
        { key: "D", text: "Turn your back to them" },
      ],
    },
    {
      prompt: "A patient shows a weapon at the front desk. You should:",
      choices: [
        { key: "A", text: "Try to talk them down" },
        { key: "B", text: "Disengage, get to safety, and call 911" },
        { key: "C", text: "Ask them to put it in a locker" },
        { key: "D", text: "Finish checking them in" },
      ],
    },
    {
      prompt: "A patient makes a verbal threat but leaves. Should you report it?",
      choices: [
        { key: "A", text: "No, nobody was hurt" },
        { key: "B", text: "Yes, report every incident including verbal threats the same day" },
        { key: "C", text: "Only if it happens three times" },
        { key: "D", text: "Only to coworkers" },
      ],
    },
    {
      prompt: "Who decides whether to discharge a patient from the practice for threatening behavior?",
      choices: [
        { key: "A", text: "The front desk staff member" },
        { key: "B", text: "The provider and Practice Manager under practice policy" },
        { key: "C", text: "The building security guard" },
        { key: "D", text: "Any coworker" },
      ],
    },
    {
      prompt: "Which is a good way to offer choices during de-escalation?",
      choices: [
        { key: "A", text: "Offer something you can't deliver" },
        { key: "B", text: "Give two realistic options you can actually provide" },
        { key: "C", text: "Give no options" },
        { key: "D", text: "Promise a refund without checking" },
      ],
    },
  ],
  8: [
    {
      prompt: "Standard Precautions apply to:",
      choices: [
        { key: "A", text: "Only patients known to have an infection" },
        { key: "B", text: "Every patient, every time" },
        { key: "C", text: "Only patients with HIV" },
        { key: "D", text: "Only during flu season" },
      ],
    },
    {
      prompt: "Alcohol-based hand rub should contain at least:",
      choices: [
        { key: "A", text: "30% alcohol" },
        { key: "B", text: "45% alcohol" },
        { key: "C", text: "60% alcohol" },
        { key: "D", text: "100% alcohol" },
      ],
    },
    {
      prompt: "When should you wash with soap and water instead of hand rub?",
      choices: [
        { key: "A", text: "Never" },
        { key: "B", text: "When hands are visibly soiled and after caring for patients with suspected C. diff or norovirus" },
        { key: "C", text: "Only at the end of the day" },
        { key: "D", text: "Only after typing" },
      ],
    },
    {
      prompt: "Wearing gloves means you can skip hand hygiene.",
      choices: TF(),
    },
    {
      prompt: "A patient checks in coughing. The best first step is to:",
      choices: [
        { key: "A", text: "Ignore it" },
        { key: "B", text: "Offer a mask and tissues, and seat them away from others or room them promptly" },
        { key: "C", text: "Ask them to leave" },
        { key: "D", text: "Give them cough medicine" },
      ],
    },
    {
      prompt: "Fever with a rash may mean an airborne disease such as measles. Front desk staff should:",
      choices: [
        { key: "A", text: "Seat the patient in the middle of the waiting room" },
        { key: "B", text: "Mask the patient and alert clinical staff right away so they can be placed in a closed room" },
        { key: "C", text: "Send the patient home without telling anyone" },
        { key: "D", text: "Wait until the visit time" },
      ],
    },
    {
      prompt: "\"One needle, one syringe, only one time\" means:",
      choices: [
        { key: "A", text: "A syringe may be reused if the needle is changed" },
        { key: "B", text: "Needles and syringes are never reused" },
        { key: "C", text: "A needle can be reused on the same patient" },
        { key: "D", text: "It only applies to vaccines" },
      ],
    },
    {
      prompt: "Wet contact time on a disinfectant label means:",
      choices: [
        { key: "A", text: "How long until the product expires" },
        { key: "B", text: "How long the surface must stay wet for the disinfectant to work" },
        { key: "C", text: "How long to wait before cleaning" },
        { key: "D", text: "How long to dry with a towel" },
      ],
    },
    {
      prompt: "Licensed staff (physicians, PAs, RNs, LPNs, NPs) can use this module to meet the NYSED infection control coursework requirement.",
      choices: TF(),
    },
  ],
  9: [
    {
      prompt: "In New York, a medical assistant with national CMA certification may give vaccines.",
      choices: TF(),
    },
    {
      prompt: "Which task may an MA perform after training?",
      choices: [
        { key: "A", text: "Giving a flu shot" },
        { key: "B", text: "Measuring vital signs" },
        { key: "C", text: "Drawing up a B12 injection" },
        { key: "D", text: "Triaging phone calls" },
      ],
    },
    {
      prompt: "Which task is NOT allowed for an MA?",
      choices: [
        { key: "A", text: "Performing an ECG" },
        { key: "B", text: "Removing sutures under supervision after a licensed evaluation" },
        { key: "C", text: "Administering a nebulizer treatment" },
        { key: "D", text: "Collecting a throat swab" },
      ],
    },
    {
      prompt: "An MA may perform phlebotomy if:",
      choices: [
        { key: "A", text: "Never" },
        { key: "B", text: "Properly trained and in a CLIA-waived facility" },
        { key: "C", text: "Only on coworkers" },
        { key: "D", text: "Only if a patient insists" },
      ],
    },
    {
      prompt: "A patient's rapid strep test is positive. Who tells the patient?",
      choices: [
        { key: "A", text: "The MA who ran the test" },
        { key: "B", text: "A licensed professional" },
        { key: "C", text: "The front desk" },
        { key: "D", text: "Anyone available" },
      ],
    },
    {
      prompt: "A patient calls with chest pain and asks if she needs to come in. The MA should:",
      choices: [
        { key: "A", text: "Decide based on experience" },
        { key: "B", text: "Route immediately to a licensed clinician (or advise 911 per protocol for emergencies)" },
        { key: "C", text: "Tell her to wait until tomorrow" },
        { key: "D", text: "Schedule her next week" },
      ],
    },
    {
      prompt: "A licensed professional who knowingly delegates a restricted task to an MA:",
      choices: [
        { key: "A", text: "Is following best practice" },
        { key: "B", text: "Commits professional misconduct under NY Education Law" },
        { key: "C", text: "Is protected if the MA is certified" },
        { key: "D", text: "Is only violating a payer rule" },
      ],
    },
    {
      prompt: "In eCW, an MA acting as a scribe may:",
      choices: [
        { key: "A", text: "Enter chief complaint, medications, allergies, and histories" },
        { key: "B", text: "Sign prescriptions" },
        { key: "C", text: "Interpret lab results" },
        { key: "D", text: "Change a provider's assessment" },
      ],
    },
    {
      prompt: "Which is allowed for an MA?",
      choices: [
        { key: "A", text: "Teaching a patient to self-inject insulin" },
        { key: "B", text: "Applying an allergen patch test (without interpreting it)" },
        { key: "C", text: "Prepping skin before a procedure" },
        { key: "D", text: "Setting up a sterile field" },
      ],
    },
    {
      prompt: "If you are asked to do a task outside your scope, you should:",
      choices: [
        { key: "A", text: "Do it once to be helpful" },
        { key: "B", text: "Politely decline, offer to get a licensed staff member, and report pressure to the clinical lead or Practice Manager" },
        { key: "C", text: "Do it if no one sees" },
        { key: "D", text: "Quit immediately" },
      ],
    },
  ],
};
