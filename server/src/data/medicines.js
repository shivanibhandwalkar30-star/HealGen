// Curated educational medicine reference.
// This is general education only: it is NOT a prescription and must never replace
// the label on a dispensed medicine or advice from a licensed clinician/pharmacist.

export const MEDICINE_CATEGORIES = [
  'All',
  'Pain & Fever',
  'Antibiotics',
  'Diabetes',
  'Blood Pressure',
  'Heart Health',
  'Cholesterol',
  'Allergy',
  'Respiratory',
  'Digestive',
  'Vitamins & Supplements',
  'Skin Care',
];

export const MEDICINE_DISCLAIMER =
  'Medicine information is general education only. Always follow the prescription and label from your doctor or pharmacist, and never start, stop, or change a medicine or dose on your own.';

export const MEDICINES = [
  {
    id: 'paracetamol',
    name: 'Paracetamol (Acetaminophen)',
    genericName: 'Paracetamol / Acetaminophen',
    brandNames: ['Tylenol', 'Calpol', 'Panadol', 'Crocin'],
    category: 'Pain & Fever',
    prescriptionRequired: false,
    forms: ['Tablet', 'Syrup', 'Suppository', 'IV (hospital use)'],
    uses: [
      'Temporary relief of mild to moderate pain such as headache, toothache, or body ache.',
      'Reducing fever.',
      'Often used when people cannot take NSAIDs such as ibuprofen.',
    ],
    howToUse: [
      {
        title: 'Check the label and strength',
        detail:
          'Confirm the milligrams per tablet or per 5 mL of syrup. Different products and countries use different strengths, so never assume.',
      },
      {
        title: 'Take with water, with or without food',
        detail:
          'Swallow the tablet with a full glass of water. Food is not required, but taking it after a light snack can help if it upsets your stomach.',
      },
      {
        title: 'Respect the daily limit',
        detail:
          'Do not exceed the maximum daily amount printed on your product label or prescribed by your clinician. Paracetamol is also hidden in many cold and flu combinations, so add up every source.',
      },
      {
        title: 'Track how often you take it',
        detail:
          'Leave the recommended gap between doses. If pain or fever lasts more than a few days, or keeps returning, contact a clinician instead of continually increasing the dose.',
      },
    ],
    generalDosage:
      'Common adult labeling is 500–1000 mg every 4–6 hours as needed, with a maximum of about 3000–4000 mg per day depending on the product and local guidance. Lower limits apply with liver disease, low body weight, or alcohol use. Your clinician’s instructions override general labeling.',
    avoid: [
      'Do not combine multiple products that all contain paracetamol.',
      'Avoid alcohol while taking it.',
      'Use with extra caution (and clinician advice) if you have liver disease.',
    ],
    warnings: [
      'Overdose can cause serious liver damage, sometimes without early symptoms.',
      'Seek urgent help even if you feel well after taking too much.',
      'Fever above 39.4°C (103°F), or fever lasting more than 3 days, needs medical review.',
    ],
    sideEffects: [
      'Usually well tolerated at correct doses.',
      'Rare: rash, nausea, blood abnormalities.',
      'Very rare: severe skin reactions or liver injury.',
    ],
    interactions: [
      'Warfarin (regular high-dose use can affect INR).',
      'Alcohol and other liver-stressing medicines.',
      'Some anti-seizure medicines can affect how it is processed.',
    ],
    storage: 'Store below 25°C (77°F), away from moisture and out of reach of children.',
    whenToSeekHelp: [
      'Suspected overdose, even without symptoms.',
      'Severe abdominal pain, yellowing of eyes/skin, or dark urine.',
      'Fever with stiff neck, confusion, or breathing difficulty.',
    ],
  },
  {
    id: 'ibuprofen',
    name: 'Ibuprofen',
    genericName: 'Ibuprofen',
    brandNames: ['Advil', 'Motrin', 'Brufen', 'Nurofen'],
    category: 'Pain & Fever',
    prescriptionRequired: false,
    forms: ['Tablet', 'Capsule', 'Suspension', 'Topical gel'],
    uses: [
      'Relief of mild to moderate pain, inflammation, and fever.',
      'Menstrual cramps, dental pain, muscle strains, and some joint pain.',
    ],
    howToUse: [
      {
        title: 'Take with food or milk',
        detail:
          'Taking ibuprofen with a meal or a glass of milk reduces the chance of stomach irritation.',
      },
      {
        title: 'Use the lowest effective dose',
        detail:
          'Follow the label or prescription. Do not take more often than the label allows.',
      },
      {
        title: 'Stay hydrated',
        detail:
          'Drink water through the day, especially during hot weather or exercise, to support kidney safety.',
      },
      {
        title: 'Limit long-term use',
        detail:
          'Regular use for more than a few days should be reviewed by a clinician, especially if you have stomach, kidney, or heart conditions.',
      },
    ],
    generalDosage:
      'Common adult over-the-counter labeling is 200–400 mg every 4–6 hours as needed, not exceeding about 1200 mg/day without medical supervision. Prescription doses can be higher and must come from your clinician.',
    avoid: [
      'Do not use with other NSAIDs (aspirin, naproxen, diclofenac) unless told to.',
      'Avoid in the third trimester of pregnancy unless advised.',
      'Avoid with active stomach ulcers or severe kidney disease.',
    ],
    warnings: [
      'Can cause stomach bleeding, especially with long use or alcohol.',
      'Can raise blood pressure and reduce kidney function.',
      'Not the preferred fever medicine for young children in some guidelines; check with a pediatric clinician.',
    ],
    sideEffects: [
      'Stomach upset, heartburn, nausea.',
      'Dizziness or headache.',
      'Fluid retention and raised blood pressure with regular use.',
    ],
    interactions: [
      'Blood thinners such as warfarin or apixaban.',
      'Blood pressure medicines and diuretics.',
      'SSRI antidepressants (higher bleeding risk).',
      'Lithium and methotrexate.',
    ],
    storage: 'Store at room temperature, away from moisture and direct sunlight.',
    whenToSeekHelp: [
      'Black or bloody stools, vomiting blood, or severe stomach pain.',
      'Swelling of the face, lips, or tongue, or breathing difficulty.',
      'Chest pain or sudden weakness.',
    ],
  },
  {
    id: 'amoxicillin',
    name: 'Amoxicillin',
    genericName: 'Amoxicillin',
    brandNames: ['Amoxil', 'Mox', 'Novamox'],
    category: 'Antibiotics',
    prescriptionRequired: true,
    forms: ['Capsule', 'Tablet', 'Oral suspension'],
    uses: [
      'Treating certain bacterial infections of the ear, throat, chest, urine, or skin.',
      'Part of combination therapy for some stomach ulcer infections.',
      'Dental infection treatment when prescribed.',
    ],
    howToUse: [
      {
        title: 'Take exactly as prescribed',
        detail:
          'Use the strength and schedule on your prescription. Do not skip doses or stop early, even if you feel better.',
      },
      {
        title: 'Take at evenly spaced times',
        detail:
          'If prescribed three times a day, space doses roughly 8 hours apart. Set an alarm if needed.',
      },
      {
        title: 'Take with or without food',
        detail:
          'Food does not usually matter, but a snack can reduce nausea. Shake liquid suspensions well and measure with the dosing spoon or syringe provided.',
      },
      {
        title: 'Finish the full course',
        detail:
          'Stopping early can allow surviving bacteria to regrow and become harder to treat. Ask your pharmacist what to do if you miss a dose.',
      },
    ],
    generalDosage:
      'Dose depends on the infection, age, weight, and kidney function. Only your prescriber can set it. Never use leftover antibiotics or share them with others.',
    avoid: [
      'Do not use for viral colds or flu; antibiotics do not treat viruses.',
      'Tell the prescriber about any penicillin allergy before starting.',
    ],
    warnings: [
      'Allergic reactions can be immediate and severe.',
      'Can cause antibiotic-associated diarrhea; severe diarrhea may be a serious infection (C. difficile).',
      'May reduce the effectiveness of some hormonal contraceptives in some guidelines; ask your pharmacist.',
    ],
    sideEffects: [
      'Nausea, vomiting, diarrhea.',
      'Rash or itching.',
      'Yeast infections.',
    ],
    interactions: [
      'Warfarin (bleeding risk may change).',
      'Allopurinol (more rash).',
      'Methotrexate and some gout medicines.',
    ],
    storage: 'Capsules/tablets at room temperature. Liquid suspension may need refrigeration and has a limited shelf life—check the label.',
    whenToSeekHelp: [
      'Facial swelling, hives, or trouble breathing.',
      'Severe or bloody diarrhea.',
      'Rash spreading quickly or blistering.',
    ],
  },
  {
    id: 'azithromycin',
    name: 'Azithromycin',
    genericName: 'Azithromycin',
    brandNames: ['Zithromax', 'Azee', 'Azithral'],
    category: 'Antibiotics',
    prescriptionRequired: true,
    forms: ['Tablet', 'Oral suspension', 'IV (hospital use)'],
    uses: [
      'Certain respiratory, throat, skin, and sexually transmitted bacterial infections when prescribed.',
      'Some atypical pneumonia and whooping cough treatment plans.',
    ],
    howToUse: [
      {
        title: 'Follow the exact schedule',
        detail:
          'Azithromycin is often given once daily for a short course. Complete the prescribed number of days even if symptoms improve.',
      },
      {
        title: 'Take with or without food',
        detail:
          'Take with water. If it upsets your stomach, a light meal may help; check your product label for specific instructions.',
      },
      {
        title: 'Do not double up',
        detail:
          'If you miss a dose, follow the pharmacist’s advice rather than taking two doses together.',
      },
      {
        title: 'Watch for heart rhythm symptoms',
        detail:
          'Tell your clinician if you feel palpitations, faint, or have a known heart rhythm condition before starting.',
      },
    ],
    generalDosage:
      'Common regimens include a single large dose or a short 3–5 day course, but the exact dose depends on the infection and your health history. Only your prescriber can determine it.',
    avoid: [
      'Do not share or reuse leftover antibiotics.',
      'Tell the prescriber about QT-prolonging medicines or heart rhythm problems.',
    ],
    warnings: [
      'Can prolong the QT interval (heart rhythm risk).',
      'Rare liver injury.',
      'Severe diarrhea may indicate C. difficile infection.',
    ],
    sideEffects: ['Nausea, diarrhea, abdominal pain.', 'Headache.', 'Rare: palpitations, liver problems, allergic reaction.'],
    interactions: [
      'Other QT-prolonging medicines (some antidepressants, antipsychotics, antiarrhythmics).',
      'Antacids containing aluminium or magnesium (can reduce absorption; separate doses).',
      'Warfarin.',
    ],
    storage: 'Store at room temperature. Refrigerate liquid suspension if the label says so; discard after the stated period.',
    whenToSeekHelp: [
      'Fainting, palpitations, or unusual shortness of breath.',
      'Yellowing of eyes or skin, dark urine.',
      'Severe or bloody diarrhea.',
    ],
  },
  {
    id: 'metformin',
    name: 'Metformin',
    genericName: 'Metformin hydrochloride',
    brandNames: ['Glucophage', 'Glycomet', 'Fortamet'],
    category: 'Diabetes',
    prescriptionRequired: true,
    forms: ['Tablet', 'Extended-release tablet', 'Oral solution'],
    uses: [
      'Lowering blood sugar in type 2 diabetes, alongside diet and activity.',
      'Sometimes used in prediabetes or polycystic ovary syndrome (PCOS) under specialist care.',
    ],
    howToUse: [
      {
        title: 'Take with meals',
        detail:
          'Take metformin with or right after a meal to reduce stomach upset. Extended-release tablets are usually taken once daily with the evening meal.',
      },
      {
        title: 'Swallow extended-release tablets whole',
        detail:
          'Do not crush, chew, or split extended-release tablets unless your pharmacist says it is safe.',
      },
      {
        title: 'Start low and build up',
        detail:
          'Clinicians often start with a lower dose and increase gradually. Report persistent diarrhea or nausea rather than adjusting the dose yourself.',
      },
      {
        title: 'Keep monitoring and follow-up',
        detail:
          'Continue the prescribed monitoring (blood sugar, kidney function, vitamin B12) and keep appointments.',
      },
    ],
    generalDosage:
      'Dosing is individualized, often starting at 500 mg once or twice daily with meals and adjusted over weeks. Your prescriber sets the target dose.',
    avoid: [
      'Do not stop or change the dose without speaking to your clinician.',
      'Avoid heavy alcohol use.',
      'Temporary pauses may be advised around contrast scans or surgery—ask your clinician.',
    ],
    warnings: [
      'Rare but serious: lactic acidosis, especially with severe kidney disease, liver disease, or dehydration.',
      'Long-term use can contribute to vitamin B12 deficiency.',
      'Sick-day rules: dehydration, vomiting, or severe infection need medical advice.',
    ],
    sideEffects: ['Diarrhea, nausea, abdominal discomfort.', 'Metallic taste.', 'Reduced appetite.', 'Vitamin B12 deficiency with long use.'],
    interactions: [
      'Contrast dye for scans (kidney risk; may need a temporary pause).',
      'Alcohol.',
      'Some diuretics and kidney-affecting medicines.',
      'Cimetidine can raise metformin levels.',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Trouble breathing, severe weakness, muscle pain, or stomach pain with vomiting (possible lactic acidosis).',
      'Blood sugar very high with thirst, confusion, or vomiting.',
      'Severe dehydration or persistent vomiting.',
    ],
  },
  {
    id: 'amlodipine',
    name: 'Amlodipine',
    genericName: 'Amlodipine besylate',
    brandNames: ['Norvasc', 'Amlong', 'Stamlo'],
    category: 'Blood Pressure',
    prescriptionRequired: true,
    forms: ['Tablet'],
    uses: [
      'Treating high blood pressure.',
      'Preventing chest pain (angina) in some patients.',
    ],
    howToUse: [
      {
        title: 'Take once daily at the same time',
        detail:
          'Pick a consistent time each day, with or without food, and stick to it.',
      },
      {
        title: 'Do not stop suddenly',
        detail:
          'Stopping blood pressure medicine abruptly can cause rebound problems. Changes should be planned with your clinician.',
      },
      {
        title: 'Expect gradual effects',
        detail:
          'Blood pressure may take days to weeks to settle. Keep monitoring and attend follow-up visits.',
      },
      {
        title: 'Manage ankle swelling',
        detail:
          'Elevating the legs and avoiding long standing can help mild swelling. Tell your clinician if it persists or is severe.',
      },
    ],
    generalDosage:
      'Adults often start at 5 mg once daily, with adjustment by the prescriber. Do not self-adjust based on a single home reading.',
    avoid: [
      'Avoid sudden discontinuation.',
      'Tell your clinician if you are pregnant, planning pregnancy, or breastfeeding.',
    ],
    warnings: [
      'Can cause low blood pressure and dizziness, especially when standing up quickly.',
      'Ankle swelling is common.',
      'Rare liver effects.',
    ],
    sideEffects: ['Ankle or leg swelling.', 'Headache.', 'Flushing.', 'Dizziness.', 'Palpitations.'],
    interactions: [
      'Other blood pressure medicines.',
      'Some antifungal medicines and antibiotics (via CYP3A4).',
      'Grapefruit may increase levels in some people.',
    ],
    storage: 'Store at room temperature, away from light and moisture.',
    whenToSeekHelp: [
      'Fainting or severe dizziness.',
      'Chest pain that is new, severe, or not improving.',
      'Swelling that is sudden or involves breathing difficulty.',
    ],
  },
  {
    id: 'losartan',
    name: 'Losartan',
    genericName: 'Losartan potassium',
    brandNames: ['Cozaar', 'Losar', 'Repace'],
    category: 'Blood Pressure',
    prescriptionRequired: true,
    forms: ['Tablet'],
    uses: [
      'Treating high blood pressure.',
      'Protecting kidneys in some people with diabetes and kidney disease.',
      'Some heart failure and stroke-risk reduction plans.',
    ],
    howToUse: [
      {
        title: 'Take once daily as prescribed',
        detail:
          'Take at the same time each day, with or without food.',
      },
      {
        title: 'Monitor blood pressure and labs',
        detail:
          'Keep home readings and attend kidney and potassium blood tests as requested.',
      },
      {
        title: 'Stay hydrated but avoid extreme fluid changes',
        detail:
          'Heavy sweating, vomiting, or diarrhea can lower blood pressure; ask your clinician about sick-day guidance.',
      },
      {
        title: 'Do not use potassium supplements casually',
        detail:
          'Losartan can raise potassium. Only use supplements or salt substitutes if your clinician approves.',
      },
    ],
    generalDosage:
      'Adults often start at 50 mg once daily, adjusted by the prescriber based on response and labs.',
    avoid: [
      'Avoid during pregnancy.',
      'Do not combine with potassium supplements or salt substitutes unless approved.',
    ],
    warnings: [
      'Can raise potassium and creatinine.',
      'Can cause low blood pressure and dizziness.',
      'Angioedema (facial swelling) is rare but serious.',
    ],
    sideEffects: ['Dizziness.', 'Fatigue.', 'Headache.', 'Raised potassium.', 'Changes in kidney labs.'],
    interactions: [
      'Potassium-sparing diuretics and potassium supplements.',
      'NSAIDs such as ibuprofen (kidney risk).',
      'Lithium.',
      'Other blood pressure medicines.',
    ],
    storage: 'Store at room temperature, protected from moisture.',
    whenToSeekHelp: [
      'Swelling of lips, tongue, or face.',
      'Fainting or very low blood pressure.',
      'Muscle weakness or palpitations (possible high potassium).',
    ],
  },
  {
    id: 'atorvastatin',
    name: 'Atorvastatin',
    genericName: 'Atorvastatin calcium',
    brandNames: ['Lipitor', 'Atorva', 'Storvas'],
    category: 'Cholesterol',
    prescriptionRequired: true,
    forms: ['Tablet'],
    uses: [
      'Lowering LDL ("bad") cholesterol and triglycerides.',
      'Reducing cardiovascular risk in people with heart disease, diabetes, or high risk.',
    ],
    howToUse: [
      {
        title: 'Take once daily',
        detail:
          'Atorvastatin is usually taken once daily at any time of day, with or without food.',
      },
      {
        title: 'Keep up diet and activity changes',
        detail:
          'The medicine works best alongside the eating and activity plan your clinician recommends.',
      },
      {
        title: 'Get follow-up blood tests',
        detail:
          'Liver tests and cholesterol panels are usually checked after starting or changing the dose.',
      },
      {
        title: 'Report muscle symptoms',
        detail:
          'Tell your clinician about new or unusual muscle pain, weakness, or dark urine.',
      },
    ],
    generalDosage:
      'Common adult doses range from 10–80 mg once daily, selected by the prescriber based on risk and response.',
    avoid: [
      'Avoid during pregnancy and breastfeeding unless specifically advised.',
      'Avoid grapefruit juice in large quantities.',
    ],
    warnings: [
      'Rare muscle injury (myopathy/rhabdomyolysis).',
      'Liver enzyme changes.',
      'Small increase in blood sugar risk in some people.',
    ],
    sideEffects: ['Muscle aches.', 'Headache.', 'Digestive upset.', 'Raised liver enzymes.'],
    interactions: [
      'Some antibiotics and antifungals.',
      'Grapefruit juice.',
      'Other cholesterol medicines and cyclosporine.',
      'Warfarin (monitoring may be needed).',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Severe muscle pain, weakness, or dark brown urine.',
      'Yellowing of eyes/skin or severe abdominal pain.',
      'Allergic reaction.',
    ],
  },
  {
    id: 'cetirizine',
    name: 'Cetirizine',
    genericName: 'Cetirizine hydrochloride',
    brandNames: ['Zyrtec', 'Cetzine', 'Alerid'],
    category: 'Allergy',
    prescriptionRequired: false,
    forms: ['Tablet', 'Syrup', 'Oral drops'],
    uses: [
      'Relief of hay fever, sneezing, runny nose, and itchy/watery eyes.',
      'Hives and other allergic skin reactions.',
    ],
    howToUse: [
      {
        title: 'Take once daily',
        detail:
          'Take at the same time each day, with or without food. Many people prefer the evening if it makes them sleepy.',
      },
      {
        title: 'Measure liquids carefully',
        detail:
          'Use the measuring cup or syringe supplied with the liquid; household spoons are not accurate.',
      },
      {
        title: 'Avoid driving if drowsy',
        detail:
          'Cetirizine is less sedating than older antihistamines but can still make some people sleepy.',
      },
      {
        title: 'Do not double doses',
        detail:
          'If you miss a dose, take it when you remember unless it is almost time for the next one.',
      },
    ],
    generalDosage:
      'Common adult labeling is 10 mg once daily. Children’s doses depend on age and product; follow the pediatric label or clinician advice.',
    avoid: [
      'Avoid alcohol and other sedating medicines if you feel drowsy.',
      'Ask a clinician before use in severe kidney disease.',
    ],
    warnings: ['May cause drowsiness.', 'Rarely causes agitation or rapid heartbeat.', 'Not for emergency allergic reactions (anaphylaxis).'],
    sideEffects: ['Sleepiness.', 'Dry mouth.', 'Fatigue.', 'Headache.'],
    interactions: ['Alcohol and sedatives.', 'Other antihistamines.', 'Some CNS depressants.'],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Swelling of face, lips, or throat, or trouble breathing (use emergency services).',
      'Widespread painful rash or fever.',
      'Symptoms not improving after several days.',
    ],
  },
  {
    id: 'salbutamol-inhaler',
    name: 'Salbutamol Inhaler',
    genericName: 'Salbutamol (Albuterol)',
    brandNames: ['Ventolin', 'Asthalin', 'ProAir'],
    category: 'Respiratory',
    prescriptionRequired: true,
    forms: ['Metered-dose inhaler', 'Nebulizer solution', 'Tablet'],
    uses: [
      'Quick relief of wheezing and breathlessness in asthma.',
      'Relief of bronchospasm in some other lung conditions.',
      'Preventing exercise-induced asthma when advised.',
    ],
    howToUse: [
      {
        title: 'Shake and prepare the inhaler',
        detail:
          'Remove the cap, shake the inhaler well, and check the dose counter or canister if available.',
      },
      {
        title: 'Breathe out, then inhale slowly',
        detail:
          'Breathe out gently. Press the canister as you start a slow, deep breath through your mouth. Hold your breath for about 10 seconds, then breathe out slowly.',
      },
      {
        title: 'Use a spacer if available',
        detail:
          'A spacer helps more medicine reach the lungs and reduces mouth/throat irritation, especially for children and older adults.',
      },
      {
        title: 'Rinse and track use',
        detail:
          'Rinse your mouth after use. Keep track of how often you need it—frequent use can signal worsening asthma and needs review.',
      },
    ],
    generalDosage:
      'Reliever inhalers are usually used as 1–2 puffs when needed, as prescribed. A written asthma action plan from your clinician should guide frequency and emergency steps.',
    avoid: [
      'Do not rely on a reliever inhaler alone if you have frequent symptoms; ask about preventer therapy.',
      'Do not use more than prescribed without urgent medical advice.',
    ],
    warnings: [
      'Can cause rapid heartbeat, tremor, and headache.',
      'Overuse can be dangerous and may hide worsening asthma.',
      'Seek emergency care for severe attacks not responding to the reliever.',
    ],
    sideEffects: ['Tremor.', 'Fast heartbeat.', 'Headache.', 'Nervousness.', 'Throat irritation.'],
    interactions: [
      'Beta-blockers can oppose its effect.',
      'Other stimulants and some antidepressants can increase heart rate.',
      'Diuretics can lower potassium with high doses.',
    ],
    storage: 'Store at room temperature, away from heat and direct sunlight. Do not puncture or burn the canister.',
    whenToSeekHelp: [
      'Breathing does not improve after using the reliever as directed.',
      'Lips or fingertips turn blue, or speaking is difficult.',
      'Chest pain or a very fast, irregular heartbeat.',
    ],
  },
  {
    id: 'omeprazole',
    name: 'Omeprazole',
    genericName: 'Omeprazole',
    brandNames: ['Prilosec', 'Omez', 'Losec'],
    category: 'Digestive',
    prescriptionRequired: false,
    forms: ['Capsule', 'Delayed-release tablet', 'Oral suspension'],
    uses: [
      'Reducing stomach acid in reflux (GERD) and heartburn.',
      'Treating some stomach and duodenal ulcers.',
      'Part of plans to protect the stomach when needed.',
    ],
    howToUse: [
      {
        title: 'Take before a meal',
        detail:
          'Take 30–60 minutes before breakfast or the first meal of the day for best effect.',
      },
      {
        title: 'Swallow capsules whole',
        detail:
          'Do not crush or chew delayed-release capsules unless your pharmacist says to open and mix them safely.',
      },
      {
        title: 'Be consistent',
        detail:
          'Take it daily at the same time. It works over days, not as an instant antacid.',
      },
      {
        title: 'Review long-term use',
        detail:
          'If you need it for more than a few weeks, talk to a clinician about the reason and whether monitoring is needed.',
      },
    ],
    generalDosage:
      'Common adult dosing is 20–40 mg once daily before a meal, depending on the condition. Follow your prescription or product label.',
    avoid: [
      'Do not use for sudden severe abdominal pain without medical review.',
      'Long-term use should be reviewed rather than continued indefinitely without a plan.',
    ],
    warnings: [
      'Long-term use has been linked to low magnesium, vitamin B12 deficiency, and an increased risk of some infections.',
      'Can mask symptoms of serious stomach conditions.',
      'Rare kidney inflammation.',
    ],
    sideEffects: ['Headache.', 'Nausea.', 'Diarrhea or constipation.', 'Gas.', 'Long-term: low magnesium/B12.'],
    interactions: [
      'Clopidogrel (reduced effect).',
      'Some antifungals and HIV medicines.',
      'Warfarin and methotrexate (monitoring may be needed).',
      'Iron and B12 absorption can change.',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Difficulty swallowing, vomiting blood, or black stools.',
      'Unintentional weight loss or persistent vomiting.',
      'Chest pain (rule out a cardiac cause).',
    ],
  },
  {
    id: 'oral-rehydration-salts',
    name: 'Oral Rehydration Salts (ORS)',
    genericName: 'Oral rehydration solution',
    brandNames: ['Pedialyte', 'Electral', 'Dioralyte'],
    category: 'Digestive',
    prescriptionRequired: false,
    forms: ['Powder sachet', 'Ready-to-drink liquid'],
    uses: [
      'Replacing water and electrolytes lost through diarrhea or vomiting.',
      'Supporting hydration during heat-related fluid loss.',
    ],
    howToUse: [
      {
        title: 'Mix exactly as directed',
        detail:
          'Dissolve one sachet in the exact volume of safe water stated on the packet. Too little or too much water can make it unsafe.',
      },
      {
        title: 'Sip slowly and often',
        detail:
          'Take small frequent sips, especially after each loose stool. A spoon or syringe helps children.',
      },
      {
        title: 'Do not boil the prepared solution',
        detail:
          'Prepare with clean water, but do not boil the mixed solution. Discard leftovers after the recommended time.',
      },
      {
        title: 'Keep breastfeeding or normal feeds',
        detail:
          'Children who are breastfeeding or eating normally should usually continue; ask a clinician for guidance.',
      },
    ],
    generalDosage:
      'Amount depends on age, weight, and fluid losses. Follow the packet and local guidance, and seek medical advice for infants, older adults, or severe dehydration.',
    avoid: [
      'Do not use sports drinks as a substitute for ORS in significant diarrhea.',
      'Do not add extra sugar or salt.',
    ],
    warnings: [
      'Severe dehydration needs urgent medical care, not just ORS at home.',
      'Kidney or heart disease may require modified fluid/electrolyte advice.',
    ],
    sideEffects: ['Rarely nausea from the salty taste.', 'Improper mixing can cause electrolyte problems.'],
    interactions: ['No major direct medicine interactions, but timing of other oral medicines may matter.'],
    storage: 'Store dry sachets in a cool, dry place. Use prepared solution within the time stated on the packet (often 24 hours if refrigerated).',
    whenToSeekHelp: [
      'No urine for 8+ hours, sunken eyes, or unusual sleepiness.',
      'Blood in stool or high fever.',
      'Persistent vomiting so fluids cannot be kept down.',
    ],
  },
  {
    id: 'vitamin-d3',
    name: 'Vitamin D3 (Cholecalciferol)',
    genericName: 'Cholecalciferol',
    brandNames: ['D3', 'Uprise-D3', 'Calcirol'],
    category: 'Vitamins & Supplements',
    prescriptionRequired: false,
    forms: ['Capsule', 'Tablet', 'Oral drops', 'Sachet'],
    uses: [
      'Preventing or treating vitamin D deficiency.',
      'Supporting bone and muscle health.',
      'Sometimes recommended in people with limited sun exposure or malabsorption.',
    ],
    howToUse: [
      {
        title: 'Take with a fat-containing meal',
        detail:
          'Vitamin D is fat-soluble; taking it with food that contains some fat improves absorption.',
      },
      {
        title: 'Follow the prescribed strength',
        detail:
          'Products vary widely (400 IU to 60,000 IU). Use only the strength and schedule your clinician recommends.',
      },
      {
        title: 'Do not repeat high-dose sachets casually',
        detail:
          'High-dose weekly or monthly regimens are for specific deficiency treatment and should be monitored.',
      },
      {
        title: 'Check levels when advised',
        detail:
          'Follow-up blood tests help confirm that levels are in range and not too high.',
      },
    ],
    generalDosage:
      'Preventive doses are commonly 400–2000 IU daily depending on age and risk. Treatment of deficiency may use higher prescribed doses. Do not exceed the amount recommended for you.',
    avoid: [
      'Avoid stacking multiple supplements that contain vitamin D.',
      'Ask before use in kidney stones, high calcium, or granulomatous disease.',
    ],
    warnings: ['Too much vitamin D can cause high calcium, nausea, weakness, and kidney problems.', 'Not a substitute for a balanced diet and sun-safe habits.'],
    sideEffects: ['Usually none at appropriate doses.', 'Excess: nausea, constipation, confusion, thirst.'],
    interactions: [
      'Thiazide diuretics (calcium rise).',
      'Some seizure medicines reduce vitamin D effect.',
      'Steroids and weight-loss medicines can affect absorption.',
    ],
    storage: 'Store at room temperature, away from light and moisture.',
    whenToSeekHelp: [
      'Confusion, severe weakness, or recurrent kidney stones.',
      'Persistent vomiting or constipation with high calcium.',
      'Symptoms of deficiency not improving.',
    ],
  },
  {
    id: 'iron-folic-acid',
    name: 'Iron + Folic Acid',
    genericName: 'Ferrous sulfate + folic acid',
    brandNames: ['Fefol', 'Autrin', 'Iron-Folic combinations'],
    category: 'Vitamins & Supplements',
    prescriptionRequired: false,
    forms: ['Tablet', 'Capsule', 'Syrup'],
    uses: [
      'Preventing or treating iron-deficiency anemia.',
      'Folic acid supplementation before and during early pregnancy.',
      'Supporting red blood cell production when advised.',
    ],
    howToUse: [
      {
        title: 'Take on an empty stomach if tolerated',
        detail:
          'Iron absorbs best without food, but taking it with a small meal reduces nausea. Avoid tea, coffee, and calcium at the same time.',
      },
      {
        title: 'Pair with vitamin C',
        detail:
          'A glass of orange juice or a vitamin C-rich food can improve iron absorption.',
      },
      {
        title: 'Expect dark stools',
        detail:
          'Black or dark green stools are a common, harmless effect of iron.',
      },
      {
        title: 'Keep away from children',
        detail:
          'Iron overdose is dangerous for children. Store securely and follow the prescribed duration.',
      },
    ],
    generalDosage:
      'Dose depends on the product and your blood test results. Pregnancy prevention doses differ from treatment doses for anemia; follow the label or prescription.',
    avoid: [
      'Do not take with tea, coffee, antacids, or calcium supplements at the same time.',
      'Avoid unless advised in conditions with iron overload (hemochromatosis).',
    ],
    warnings: [
      'Constipation and nausea are common.',
      'Iron can worsen some gastrointestinal conditions.',
      'Take folic acid as advised in pregnancy; do not self-adjust.',
    ],
    sideEffects: ['Constipation.', 'Nausea.', 'Dark stools.', 'Stomach cramps.'],
    interactions: [
      'Antacids, calcium, tea, and coffee reduce absorption.',
      'Some antibiotics (tetracyclines, quinolones) need separation.',
      'Levothyroxine absorption can be reduced.',
    ],
    storage: 'Store at room temperature, away from moisture and out of reach of children.',
    whenToSeekHelp: [
      'Severe abdominal pain or black, tarry stools (can also be from iron).',
      'Allergic reaction.',
      'Anemia symptoms worsening despite treatment.',
    ],
  },
  {
    id: 'levothyroxine',
    name: 'Levothyroxine',
    genericName: 'Levothyroxine sodium',
    brandNames: ['Synthroid', 'Eltroxin', 'Thyronorm'],
    category: 'Diabetes',
    prescriptionRequired: true,
    forms: ['Tablet', 'Oral solution'],
    uses: [
      'Replacing thyroid hormone in hypothyroidism.',
      'Suppressing thyroid-stimulating hormone in some thyroid conditions.',
    ],
    howToUse: [
      {
        title: 'Take on an empty stomach',
        detail:
          'Take 30–60 minutes before breakfast (or at bedtime if your clinician prefers) with water.',
      },
      {
        title: 'Keep timing consistent',
        detail:
          'Take it the same way every day, and separate it from calcium, iron, antacids, and some other medicines by at least 4 hours.',
      },
      {
        title: 'Do not switch brands casually',
        detail:
          'Different products can have slightly different absorption. Ask your clinician before changing brand or formulation.',
      },
      {
        title: 'Get regular thyroid blood tests',
        detail:
          'Dose adjustments are based on TSH and symptoms; never change the dose yourself.',
      },
    ],
    generalDosage:
      'Doses are individualized and adjusted slowly based on TSH and clinical response. Your prescriber sets and monitors the dose.',
    avoid: [
      'Do not take with calcium, iron, or antacids at the same time.',
      'Do not stop without medical advice.',
    ],
    warnings: [
      'Too much can cause palpitations, anxiety, tremor, and bone loss.',
      'Too little can cause fatigue, weight gain, and low mood.',
      'Special care in pregnancy and heart disease.',
    ],
    sideEffects: ['Usually reflect dose: palpitations, tremor, insomnia, sweating.', 'Hair thinning early in treatment.', 'Menstrual changes.'],
    interactions: [
      'Calcium, iron, antacids, and multivitamins (separate by 4 hours).',
      'Warfarin (monitoring may change).',
      'Some seizure medicines and PPIs can affect absorption.',
    ],
    storage: 'Store at room temperature, away from light and moisture.',
    whenToSeekHelp: [
      'Chest pain, severe palpitations, or unusual breathlessness.',
      'Severe anxiety, tremor, or inability to sleep.',
      'Pregnancy or planning pregnancy (needs early review).',
    ],
  },
  {
    id: 'calcium-vitamin-d',
    name: 'Calcium + Vitamin D',
    genericName: 'Calcium carbonate + cholecalciferol',
    brandNames: ['Caltrate', 'Shelcal', 'Ostocalcium'],
    category: 'Vitamins & Supplements',
    prescriptionRequired: false,
    forms: ['Tablet', 'Chewable tablet', 'Sachet'],
    uses: [
      'Supporting bone health when dietary calcium is low.',
      'Preventing or treating calcium/vitamin D deficiency.',
      'Sometimes prescribed alongside osteoporosis treatment.',
    ],
    howToUse: [
      {
        title: 'Take with food',
        detail:
          'Calcium carbonate absorbs better with a meal. If you take it twice daily, split the doses rather than taking a large amount at once.',
      },
      {
        title: 'Separate from thyroid, iron, and some antibiotics',
        detail:
          'Calcium can block absorption of levothyroxine, iron, and certain antibiotics. Leave at least 4 hours between them.',
      },
      {
        title: 'Chew or swallow as instructed',
        detail:
          'Chewable tablets should be fully chewed. Swallow regular tablets with water.',
      },
      {
        title: 'Do not exceed the recommended amount',
        detail:
          'Include calcium from food and other supplements when checking your total intake.',
      },
    ],
    generalDosage:
      'Doses vary by age, diet, and pregnancy/lactation needs. Follow the product label or prescription; typical supplements provide 500–600 mg calcium per dose with vitamin D.',
    avoid: [
      'Avoid extra calcium if you have high blood calcium or certain kidney stone risks without advice.',
      'Do not take at the same time as thyroid medicine or iron.',
    ],
    warnings: ['Excess calcium can cause constipation, kidney stones, and confusion.', 'Vitamin D excess can raise calcium.', 'Kidney disease needs individualized advice.'],
    sideEffects: ['Constipation.', 'Bloating.', 'Gas.'],
    interactions: [
      'Levothyroxine.',
      'Iron supplements.',
      'Tetracycline and quinolone antibiotics.',
      'Some osteoporosis medicines need specific timing.',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Severe constipation or abdominal pain.',
      'Confusion, thirst, or frequent urination (possible high calcium).',
      'Kidney stone symptoms.',
    ],
  },
  {
    id: 'hydrocortisone-cream',
    name: 'Hydrocortisone Cream',
    genericName: 'Hydrocortisone (topical)',
    brandNames: ['Cortizone-10', 'Locoid', 'Hydrocort'],
    category: 'Skin Care',
    prescriptionRequired: false,
    forms: ['Cream', 'Ointment', 'Lotion'],
    uses: [
      'Temporary relief of itching and inflammation from eczema, insect bites, or mild contact dermatitis.',
      'Reducing redness and swelling in mild skin irritation.',
    ],
    howToUse: [
      {
        title: 'Wash and dry the area',
        detail:
          'Clean the skin gently and pat dry before applying.',
      },
      {
        title: 'Apply a thin layer',
        detail:
          'Use a thin film over the affected area only. A fingertip unit (the amount from the tip of an adult index finger to the first crease) covers roughly two adult palms.',
      },
      {
        title: 'Rub in gently and wash hands',
        detail:
          'Massage lightly until absorbed. Wash your hands afterward unless your hands are the treated area.',
      },
      {
        title: 'Do not cover unless told',
        detail:
          'Avoid tight bandages or plastic wrap unless your clinician instructs it; covering increases absorption.',
      },
    ],
    generalDosage:
      'Over-the-counter hydrocortisone is typically 0.5–1% applied 1–2 times daily for a short period (often up to 7 days). Use the lowest strength that works; prescription strengths need clinician guidance.',
    avoid: [
      'Do not use on broken skin, infected areas, or the face unless advised.',
      'Avoid the eye area and diaper area without clinician advice.',
      'Do not use for acne or rosacea.',
    ],
    warnings: [
      'Long-term or large-area use can thin the skin.',
      'Can mask or worsen infections.',
      'Children absorb more through the skin; use only as advised.',
    ],
    sideEffects: ['Mild burning or stinging.', 'Skin thinning with prolonged use.', 'Stretch marks.', 'Worsening infection.'],
    interactions: ['Other topical steroids increase risk of skin thinning.', 'Some skin treatments can irritate when combined.'],
    storage: 'Store at room temperature, away from heat and moisture.',
    whenToSeekHelp: [
      'Signs of infection: spreading redness, pus, fever.',
      'Rash not improving after a week or getting worse.',
      'Severe allergic reaction.',
    ],
  },
  {
    id: 'insulin-glargine',
    name: 'Insulin Glargine',
    genericName: 'Insulin glargine (long-acting)',
    brandNames: ['Lantus', 'Basaglar', 'Toujeo', 'Semglee'],
    category: 'Diabetes',
    prescriptionRequired: true,
    forms: ['Prefilled pen', 'Vial for injection'],
    uses: [
      'Providing background (basal) insulin in type 1 diabetes.',
      'Long-acting insulin support in some people with type 2 diabetes.',
    ],
    howToUse: [
      {
        title: 'Follow your insulin plan exactly',
        detail:
          'Use the dose, pen, and timing your diabetes team prescribed. Long-acting insulin is usually once daily at a consistent time.',
      },
      {
        title: 'Rotate injection sites',
        detail:
          'Inject into fatty tissue of the abdomen, thigh, or upper arm, rotating sites within the same area to prevent lumps.',
      },
      {
        title: 'Never share pens or needles',
        detail:
          'Use a new needle each time and dispose of sharps in a proper container.',
      },
      {
        title: 'Check, prime, and store correctly',
        detail:
          'Check the liquid, remove air bubbles per pen instructions, and never use cloudy or expired insulin. Follow storage rules for opened pens.',
      },
    ],
    generalDosage:
      'Basal insulin is started and adjusted by a clinician based on blood sugar patterns, meals, activity, and other medicines. Never change your insulin dose without guidance.',
    avoid: [
      'Do not skip or double doses without an individualized sick-day plan.',
      'Do not freeze insulin or use it beyond its expiry.',
    ],
    warnings: [
      'Low blood sugar (hypoglycemia) is the main risk; know the symptoms and carry fast sugar.',
      'Illness, stress, and activity change insulin needs.',
      'Severe low blood sugar can cause confusion, seizures, or loss of consciousness.',
    ],
    sideEffects: ['Low blood sugar.', 'Injection-site reactions.', 'Weight gain.', 'Lipodystrophy at repeated sites.'],
    interactions: [
      'Other diabetes medicines can increase low blood sugar risk.',
      'Steroids, some antipsychotics, and thiazides can raise blood sugar.',
      'Beta-blockers can hide low blood sugar symptoms.',
    ],
    storage: 'Unopened vials/pens: refrigerate (2–8°C), never freeze. In-use pens: follow the product label (often room temperature for a limited number of days), away from heat and light.',
    whenToSeekHelp: [
      'Blood sugar very low and not responding to fast sugar, or confusion/seizure.',
      'Persistent vomiting or inability to eat (sick-day plan needed).',
      'Blood sugar very high with thirst, deep breathing, or fruity breath.',
    ],
  },
  {
    id: 'aspirin-low-dose',
    name: 'Aspirin (Low Dose)',
    genericName: 'Acetylsalicylic acid',
    brandNames: ['Ecosprin', 'Aspirin Protect', 'Bayer Low Dose'],
    category: 'Heart Health',
    prescriptionRequired: true,
    forms: ['Enteric-coated tablet', 'Chewable tablet'],
    uses: [
      'Reducing the risk of heart attack or stroke in selected people with cardiovascular disease.',
      'Part of some post-stent or post-heart-attack plans.',
      'Not routinely recommended for primary prevention in healthy adults without clinician review.',
    ],
    howToUse: [
      {
        title: 'Take exactly the prescribed dose',
        detail:
          'Low-dose aspirin is commonly 75–100 mg once daily, but only when prescribed for you.',
      },
      {
        title: 'Take with food',
        detail:
          'Take with a meal or a glass of milk to reduce stomach irritation. Enteric-coated tablets should be swallowed whole.',
      },
      {
        title: 'Do not stop without advice',
        detail:
          'Stopping suddenly after a stent or heart event can increase clotting risk. Ask your cardiologist before stopping.',
      },
      {
        title: 'Report bleeding',
        detail:
          'Tell your clinician about unusual bruising, nosebleeds, black stools, or bleeding gums.',
      },
    ],
    generalDosage:
      'Low-dose cardiovascular aspirin is usually 75–100 mg once daily when prescribed. Never start daily aspirin for prevention on your own.',
    avoid: [
      'Avoid if you have active ulcers or a bleeding disorder unless specifically advised.',
      'Avoid in children/teens with viral illness (Reye syndrome risk).',
      'Avoid during pregnancy unless prescribed.',
    ],
    warnings: [
      'Increases bleeding risk, including stomach and brain bleeding.',
      'Can cause stomach ulcers.',
      'Can interact with many medicines and supplements.',
    ],
    sideEffects: ['Stomach irritation.', 'Easy bruising.', 'Nosebleeds.', 'Rare allergic reaction.'],
    interactions: [
      'Other NSAIDs (ibuprofen can reduce aspirin’s heart benefit).',
      'Blood thinners such as warfarin, apixaban, clopidogrel.',
      'SSRIs and steroids increase bleeding risk.',
      'Some gout medicines.',
    ],
    storage: 'Store at room temperature, away from moisture. Discard if it smells strongly of vinegar.',
    whenToSeekHelp: [
      'Black or bloody stools, vomiting blood.',
      'Sudden severe headache or unusual bruising.',
      'Wheezing or facial swelling after a dose.',
    ],
  },
  {
    id: 'metoprolol',
    name: 'Metoprolol',
    genericName: 'Metoprolol tartrate / succinate',
    brandNames: ['Lopressor', 'Metolar', 'Toprol-XL'],
    category: 'Blood Pressure',
    prescriptionRequired: true,
    forms: ['Tablet', 'Extended-release tablet'],
    uses: [
      'Treating high blood pressure.',
      'Controlling angina and some heart rhythm problems.',
      'Improving survival after some heart attacks or in heart failure (specific formulations).',
    ],
    howToUse: [
      {
        title: 'Take at the same time daily',
        detail:
          'Take with or right after a meal, following the prescription. Extended-release tablets are usually once daily; immediate-release may be split into two doses.',
      },
      {
        title: 'Swallow extended-release whole',
        detail:
          'Do not crush or chew extended-release tablets; they are designed to release slowly.',
      },
      {
        title: 'Do not stop abruptly',
        detail:
          'Stopping suddenly can worsen angina or cause a fast heartbeat. Taper only under clinician guidance.',
      },
      {
        title: 'Check pulse and blood pressure',
        detail:
          'Follow your monitoring plan. Report a very slow pulse or symptoms of low blood pressure.',
      },
    ],
    generalDosage:
      'Doses vary by formulation and condition and are adjusted by the prescriber. Do not switch between immediate- and extended-release products without advice.',
    avoid: [
      'Avoid abrupt discontinuation.',
      'Use caution in asthma or severe COPD; tell your clinician about breathing conditions.',
    ],
    warnings: [
      'Can cause slow heart rate, low blood pressure, fatigue, and dizziness.',
      'Can mask low blood sugar symptoms in diabetes.',
      'Rare worsening of heart failure when started.',
    ],
    sideEffects: ['Fatigue.', 'Dizziness.', 'Slow pulse.', 'Cold hands.', 'Sleep disturbance.'],
    interactions: [
      'Calcium channel blockers such as verapamil/diltiazem.',
      'Other blood pressure and heart rhythm medicines.',
      'Some antidepressants and antifungals.',
      'Insulin and diabetes medicines (can hide low sugar signs).',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Fainting, severe dizziness, or a very slow pulse.',
      'New or worsening breathlessness or leg swelling.',
      'Chest pain that does not settle.',
    ],
  },
  {
    id: 'montelukast',
    name: 'Montelukast',
    genericName: 'Montelukast sodium',
    brandNames: ['Singulair', 'Montair', 'Montek'],
    category: 'Respiratory',
    prescriptionRequired: true,
    forms: ['Tablet', 'Chewable tablet', 'Granules'],
    uses: [
      'Preventive (controller) treatment for asthma in some patients.',
      'Relief of allergic rhinitis symptoms.',
      'Prevention of exercise-induced narrowing of the airways in some people.',
    ],
    howToUse: [
      {
        title: 'Take once daily at the same time',
        detail:
          'Take in the evening if prescribed for asthma. It is a controller medicine, not a rescue inhaler.',
      },
      {
        title: 'Keep using your reliever as planned',
        detail:
          'Montelukast does not replace a fast-acting reliever inhaler or emergency plan.',
      },
      {
        title: 'Take with or without food',
        detail:
          'Follow the product label. Chewable tablets and granules have specific instructions for children.',
      },
      {
        title: 'Report mood changes',
        detail:
          'Tell your clinician promptly about new agitation, depression, sleep problems, or unusual thoughts.',
      },
    ],
    generalDosage:
      'Adults commonly take 10 mg once daily in the evening; children’s doses depend on age and formulation. Follow the prescription.',
    avoid: [
      'Do not use as a rescue medicine for sudden breathing difficulty.',
      'Do not stop without discussing worsening asthma risk.',
    ],
    warnings: [
      'Serious neuropsychiatric events have been reported (mood, behavior, sleep changes).',
      'Rare eosinophilic conditions.',
      'Not effective for all asthma patients.',
    ],
    sideEffects: ['Headache.', 'Abdominal pain.', 'Sleep or mood changes.', 'Upper respiratory symptoms.'],
    interactions: [
      'Some liver enzyme inducers (e.g., rifampin) can reduce levels.',
      'Fewer major interactions than many medicines, but always tell the pharmacist everything you take.',
    ],
    storage: 'Store at room temperature, away from light and moisture.',
    whenToSeekHelp: [
      'New or worsening depression, agitation, or suicidal thoughts.',
      'Asthma attack not responding to your reliever.',
      'Severe allergic reaction.',
    ],
  },
  {
    id: 'pantoprazole',
    name: 'Pantoprazole',
    genericName: 'Pantoprazole sodium',
    brandNames: ['Protonix', 'Pantop', 'Pansec'],
    category: 'Digestive',
    prescriptionRequired: true,
    forms: ['Tablet', 'IV (hospital use)'],
    uses: [
      'Treating reflux (GERD) and erosive esophagitis.',
      'Treating some ulcers and protecting the stomach when prescribed.',
      'Part of some H. pylori treatment plans.',
    ],
    howToUse: [
      {
        title: 'Take before breakfast',
        detail:
          'Take 30–60 minutes before the first meal of the day for best acid suppression.',
      },
      {
        title: 'Swallow whole',
        detail:
          'Do not crush, chew, or split the delayed-release tablet unless your pharmacist gives specific instructions.',
      },
      {
        title: 'Take consistently',
        detail:
          'Use it daily as prescribed. It is not an instant antacid and may take a few days to work fully.',
      },
      {
        title: 'Review duration',
        detail:
          'Ask your clinician how long to continue and whether step-down or monitoring is needed.',
      },
    ],
    generalDosage:
      'Common adult dosing is 20–40 mg once daily before a meal, depending on the condition. Follow the prescription.',
    avoid: ['Long-term use without review.', 'Do not use for undiagnosed severe abdominal pain without medical assessment.'],
    warnings: [
      'Long-term use may lower magnesium and vitamin B12.',
      'May increase risk of some intestinal infections.',
      'Rare kidney inflammation.',
    ],
    sideEffects: ['Headache.', 'Diarrhea.', 'Nausea.', 'Gas.', 'Long-term nutrient deficiencies.'],
    interactions: [
      'Clopidogrel may be affected (ask pharmacist).',
      'Methotrexate and some antifungals.',
      'Iron and B12 absorption can change.',
    ],
    storage: 'Store at room temperature, away from moisture.',
    whenToSeekHelp: [
      'Vomiting blood or black stools.',
      'Difficulty swallowing or unintentional weight loss.',
      'Chest pain or severe abdominal pain.',
    ],
  },
];
