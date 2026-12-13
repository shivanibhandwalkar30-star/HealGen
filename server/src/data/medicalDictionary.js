export const DICTIONARY_CATEGORIES = [
  'All',
  'Blood Tests',
  'Body Systems',
  'Medical Measurements',
  'Vital Signs',
  'Organ Function',
];

export const MEDICAL_DICTIONARY = [
  {
    id: 'hemoglobin',
    term: 'Hemoglobin',
    abbreviation: 'Hgb / Hb',
    category: 'Blood Tests',
    typicalUnits: 'g/dL (grams per deciliter)',
    simpleDefinition:
      'A protein inside red blood cells that carries oxygen from your lungs to tissues throughout your body and brings carbon dioxide back to your lungs.',
    example:
      'If a complete blood count (CBC) lists Hemoglobin at 13.8 g/dL, it measures how much oxygen-carrying protein is present in each deciliter of blood.',
    educationalNote:
      'Clinicians review hemoglobin alongside hematocrit and red blood cell counts when checking overall oxygen-carrying capacity.',
  },
  {
    id: 'hematocrit',
    term: 'Hematocrit',
    abbreviation: 'Hct',
    category: 'Blood Tests',
    typicalUnits: '% (percentage)',
    simpleDefinition:
      'The percentage of your total blood volume that is made up of red blood cells.',
    example:
      'A hematocrit of 42% means that 42 out of every 100 parts of your blood sample consist of red blood cells.',
    educationalNote:
      'Hydration status and red blood cell production can both influence hematocrit percentages.',
  },
  {
    id: 'wbc',
    term: 'White Blood Cell Count',
    abbreviation: 'WBC',
    category: 'Blood Tests',
    typicalUnits: 'cells/mcL or x10^3/uL',
    simpleDefinition:
      'A measurement of the immune system cells in your blood that help defend the body against infections and inflammation.',
    example:
      'A WBC value of 6.8 x10^3/uL reflects the concentration of white blood cells circulating at the time of the blood draw.',
    educationalNote:
      'WBC counts include several subtypes—such as neutrophils and lymphocytes—that serve different immune roles.',
  },
  {
    id: 'platelets',
    term: 'Platelet Count',
    abbreviation: 'PLT',
    category: 'Blood Tests',
    typicalUnits: 'x10^3/uL or platelets/mcL',
    simpleDefinition:
      'Tiny cell fragments in the blood that stick together at the site of an injury to form a clot and stop bleeding.',
    example:
      'A platelet count of 240 x10^3/uL indicates the number of clotting fragments per microliter of blood.',
    educationalNote:
      'Platelets are routinely measured as part of a Complete Blood Count (CBC).',
  },
  {
    id: 'hba1c',
    term: 'Hemoglobin A1c',
    abbreviation: 'HbA1c / A1C',
    category: 'Blood Tests',
    typicalUnits: '% (percentage)',
    simpleDefinition:
      'A blood test showing your average blood sugar (glucose) level over roughly the past 2 to 3 months by measuring how much sugar is attached to hemoglobin.',
    example:
      'Unlike a single fasting finger-stick test, an HbA1c of 5.4% reflects longer-term blood sugar trends over several months.',
    educationalNote:
      'Because red blood cells live about 3 months, A1c provides a rolling multi-month picture of glucose levels.',
  },
  {
    id: 'fasting-glucose',
    term: 'Fasting Blood Glucose',
    abbreviation: 'FBG / FPG',
    category: 'Blood Tests',
    typicalUnits: 'mg/dL or mmol/L',
    simpleDefinition:
      'The amount of glucose (sugar) in your blood after not eating or drinking anything except water for at least 8 hours.',
    example:
      'A fasting glucose reading of 92 mg/dL shows the baseline level of sugar circulating before a meal.',
    educationalNote:
      'Glucose is the primary energy source for the body’s cells, especially the brain.',
  },
  {
    id: 'total-cholesterol',
    term: 'Total Cholesterol',
    abbreviation: 'TC',
    category: 'Blood Tests',
    typicalUnits: 'mg/dL or mmol/L',
    simpleDefinition:
      'The combined amount of all types of cholesterol in your blood, including LDL, HDL, and a fraction of triglycerides.',
    example:
      'A lipid panel typically reports Total Cholesterol alongside LDL and HDL so clinicians can see the balance between different lipid particles.',
    educationalNote:
      'Cholesterol is a waxy substance used by the body to build cell membranes and certain hormones.',
  },
  {
    id: 'ldl-cholesterol',
    term: 'Low-Density Lipoprotein',
    abbreviation: 'LDL-C',
    category: 'Blood Tests',
    typicalUnits: 'mg/dL or mmol/L',
    simpleDefinition:
      'Often called "bad" cholesterol because high amounts can gradually deposit in the walls of arteries.',
    example:
      'On a lipid panel, LDL cholesterol is evaluated alongside HDL and triglycerides to understand cardiovascular risk factors.',
    educationalNote:
      'LDL carries cholesterol from the liver to cells throughout the body.',
  },
  {
    id: 'hdl-cholesterol',
    term: 'High-Density Lipoprotein',
    abbreviation: 'HDL-C',
    category: 'Blood Tests',
    typicalUnits: 'mg/dL or mmol/L',
    simpleDefinition:
      'Often called "good" cholesterol because it helps pick up excess cholesterol from the bloodstream and bring it back to the liver.',
    example:
      'A higher HDL level on a lipid panel is generally associated with helping clear excess cholesterol.',
    educationalNote:
      'HDL acts as a scavenger particle in the bloodstream.',
  },
  {
    id: 'triglycerides',
    term: 'Triglycerides',
    abbreviation: 'TG',
    category: 'Blood Tests',
    typicalUnits: 'mg/dL or mmol/L',
    simpleDefinition:
      'A type of fat (lipid) stored in your fat cells and carried in your blood that provides energy between meals.',
    example:
      'Eating a heavy meal right before a blood draw can temporarily raise triglycerides, which is why fasting is sometimes requested.',
    educationalNote:
      'Unused calories from carbohydrates and fats are converted into triglycerides for energy storage.',
  },
  {
    id: 'tsh',
    term: 'Thyroid-Stimulating Hormone',
    abbreviation: 'TSH',
    category: 'Blood Tests',
    typicalUnits: 'mIU/L or uIU/mL',
    simpleDefinition:
      'A hormone made by the pituitary gland in the brain that signals your thyroid gland how much thyroid hormone to produce.',
    example:
      'TSH works like a thermostat: when thyroid hormone levels drop, the pituitary releases more TSH to ask the thyroid to speed up.',
    educationalNote:
      'TSH is commonly ordered with Free T4 to evaluate thyroid function.',
  },
  {
    id: 'creatinine',
    term: 'Serum Creatinine',
    abbreviation: 'Cr / SCr',
    category: 'Organ Function',
    typicalUnits: 'mg/dL or umol/L',
    simpleDefinition:
      'A normal waste product created by daily muscle activity that healthy kidneys filter out of the blood into urine.',
    example:
      'Clinicians use blood creatinine levels—along with age and sex—to estimate kidney filtration rate (eGFR).',
    educationalNote:
      'Muscle mass and hydration can affect creatinine measurements.',
  },
  {
    id: 'egfr',
    term: 'Estimated Glomerular Filtration Rate',
    abbreviation: 'eGFR',
    category: 'Organ Function',
    typicalUnits: 'mL/min/1.73 m^2',
    simpleDefinition:
      'A calculated estimate of how efficiently your kidneys are filtering waste from your blood each minute.',
    example:
      'An eGFR report tells clinicians roughly how well the kidney’s tiny filtering units (glomeruli) are working.',
    educationalNote:
      'eGFR is calculated from serum creatinine using standardized formulas.',
  },
  {
    id: 'alt',
    term: 'Alanine Aminotransferase',
    abbreviation: 'ALT / SGPT',
    category: 'Organ Function',
    typicalUnits: 'U/L (units per liter)',
    simpleDefinition:
      'An enzyme found mainly inside liver cells that helps process proteins; small amounts are normally present in the blood.',
    example:
      'ALT appears on a Comprehensive Metabolic Panel (CMP) or Liver Function Test (LFT) to check liver cell health.',
    educationalNote:
      'ALT is often reviewed alongside AST, alkaline phosphatase, and bilirubin.',
  },
  {
    id: 'ast',
    term: 'Aspartate Aminotransferase',
    abbreviation: 'AST / SGOT',
    category: 'Organ Function',
    typicalUnits: 'U/L (units per liter)',
    simpleDefinition:
      'An enzyme found in the liver, heart, and skeletal muscles that is measured in blood panels to help assess tissue and liver health.',
    example:
      'Strenuous exercise can sometimes briefly raise AST because the enzyme also exists in muscle tissue.',
    educationalNote:
      'Clinicians interpret AST together with ALT and other clinical context.',
  },
  {
    id: 'crp',
    term: 'C-Reactive Protein',
    abbreviation: 'CRP',
    category: 'Blood Tests',
    typicalUnits: 'mg/L or mg/dL',
    simpleDefinition:
      'A protein produced by the liver whose blood level rises when there is inflammation somewhere in the body.',
    example:
      'CRP acts like a general alarm bell for inflammation, though it does not pinpoint the exact location on its own.',
    educationalNote:
      'High-sensitivity CRP (hs-CRP) is a specialized version sometimes used in cardiovascular evaluations.',
  },
  {
    id: 'cardiovascular-system',
    term: 'Cardiovascular System',
    abbreviation: 'CV System',
    category: 'Body Systems',
    typicalUnits: 'N/A',
    simpleDefinition:
      'The network made up of your heart, blood vessels (arteries, veins, capillaries), and blood that delivers oxygen and nutrients throughout the body.',
    example:
      'Blood pressure, heart rate, and lipid panels all provide information related to cardiovascular health.',
    educationalNote:
      'The heart pumps blood in two loops: one to the lungs for oxygen and one to the rest of the body.',
  },
  {
    id: 'endocrine-system',
    term: 'Endocrine System',
    abbreviation: 'Endocrine',
    category: 'Body Systems',
    typicalUnits: 'N/A',
    simpleDefinition:
      'A collection of glands—such as the thyroid, pancreas, and pituitary—that release hormones into the bloodstream to regulate metabolism, growth, and energy.',
    example:
      'Tests like TSH (thyroid) and HbA1c (blood sugar regulation) evaluate parts of the endocrine system.',
    educationalNote:
      'Hormones act as chemical messengers traveling through the bloodstream.',
  },
  {
    id: 'renal-system',
    term: 'Renal / Urinary System',
    abbreviation: 'Renal',
    category: 'Body Systems',
    typicalUnits: 'N/A',
    simpleDefinition:
      'The kidneys, ureters, bladder, and urethra, which filter waste from the blood, balance fluids and electrolytes, and produce urine.',
    example:
      'Lab values such as BUN, Creatinine, eGFR, and Urinalysis help clinicians assess renal function.',
    educationalNote:
      'The word "renal" comes from the Latin word for kidney.',
  },
  {
    id: 'hepatic-system',
    term: 'Hepatic System (Liver)',
    abbreviation: 'Hepatic',
    category: 'Body Systems',
    typicalUnits: 'N/A',
    simpleDefinition:
      'Relating to the liver—the organ that processes nutrients, produces clotting proteins, makes bile for digestion, and breaks down medications and toxins.',
    example:
      'A "hepatic function panel" measures enzymes and proteins like ALT, AST, albumin, and bilirubin.',
    educationalNote:
      '"Hepatic" is the medical adjective referring to the liver.',
  },
  {
    id: 'respiratory-system',
    term: 'Respiratory System',
    abbreviation: 'Resp',
    category: 'Body Systems',
    typicalUnits: 'N/A',
    simpleDefinition:
      'The airways and lungs that bring oxygen into the body when you inhale and remove carbon dioxide when you exhale.',
    example:
      'Oxygen saturation (SpO2) and respiratory rate measure how effectively breathing supports oxygen delivery.',
    educationalNote:
      'Gas exchange takes place in millions of tiny air sacs in the lungs called alveoli.',
  },
  {
    id: 'mg-dl',
    term: 'Milligrams per Deciliter',
    abbreviation: 'mg/dL',
    category: 'Medical Measurements',
    typicalUnits: 'mg/dL',
    simpleDefinition:
      'A standard concentration unit measuring how many milligrams of a substance (such as glucose or cholesterol) are dissolved in one-tenth of a liter (100 mL) of blood.',
    example:
      'Commonly used in US lab reports for glucose, cholesterol, calcium, and creatinine.',
    educationalNote:
      'Many international laboratories use mmol/L instead of mg/dL, so units must always be checked.',
  },
  {
    id: 'mmol-l',
    term: 'Millimoles per Liter',
    abbreviation: 'mmol/L',
    category: 'Medical Measurements',
    typicalUnits: 'mmol/L',
    simpleDefinition:
      'A metric concentration unit counting the number of molecules (in millimoles) of a substance in one liter of blood.',
    example:
      'Sodium, potassium, and international glucose or cholesterol reports frequently use mmol/L.',
    educationalNote:
      'Conversion between mg/dL and mmol/L depends on the molecular weight of each specific substance.',
  },
  {
    id: 'u-l',
    term: 'Units per Liter',
    abbreviation: 'U/L',
    category: 'Medical Measurements',
    typicalUnits: 'U/L',
    simpleDefinition:
      'A measurement of enzyme activity in one liter of blood, rather than the physical weight of the substance.',
    example:
      'Liver enzymes such as ALT and AST are commonly reported in U/L.',
    educationalNote:
      'Because enzyme activity depends on test conditions, reference ranges can vary slightly between labs.',
  },
  {
    id: 'reference-range',
    term: 'Reference Range (Normal Range)',
    abbreviation: 'Ref Range',
    category: 'Medical Measurements',
    typicalUnits: 'Varies by test',
    simpleDefinition:
      'The span of values typically seen in about 95% of healthy individuals tested with the same laboratory method.',
    example:
      'A result slightly outside a lab’s reference range does not automatically mean illness—it is a comparison guide for your clinician.',
    educationalNote:
      'Reference ranges can differ by laboratory, age, sex, and testing equipment.',
  },
  {
    id: 'blood-pressure',
    term: 'Blood Pressure',
    abbreviation: 'BP',
    category: 'Vital Signs',
    typicalUnits: 'mmHg (millimeters of mercury)',
    simpleDefinition:
      'The force of blood pushing against artery walls, written as two numbers: systolic (top number, when the heart beats) over diastolic (bottom number, when the heart rests).',
    example:
      'A reading of 118/76 mmHg means systolic pressure is 118 and diastolic pressure is 76.',
    educationalNote:
      'Activity, stress, caffeine, and cuff fit can all temporarily influence a single reading.',
  },
  {
    id: 'spo2',
    term: 'Oxygen Saturation',
    abbreviation: 'SpO2',
    category: 'Vital Signs',
    typicalUnits: '% (percentage)',
    simpleDefinition:
      'An estimate of the percentage of hemoglobin in your arterial blood that is currently carrying oxygen, commonly measured with a fingertip pulse oximeter.',
    example:
      'A pulse oximeter reading of 98% indicates that 98% of available hemoglobin binding sites are carrying oxygen.',
    educationalNote:
      'Cold fingers, nail polish, or movement can interfere with pulse oximeter accuracy.',
  },
  {
    id: 'heart-rate',
    term: 'Heart Rate (Pulse)',
    abbreviation: 'HR / bpm',
    category: 'Vital Signs',
    typicalUnits: 'bpm (beats per minute)',
    simpleDefinition:
      'The number of times your heart beats in one minute.',
    example:
      'A resting heart rate of 72 bpm means the heart contracted 72 times in a minute while at rest.',
    educationalNote:
      'Heart rate naturally rises during exercise, stress, or fever and lowers during rest and sleep.',
  },
  {
    id: 'electrolytes',
    term: 'Electrolytes (Sodium & Potassium)',
    abbreviation: 'Na+ / K+',
    category: 'Blood Tests',
    typicalUnits: 'mEq/L or mmol/L',
    simpleDefinition:
      'Minerals in your blood carrying an electrical charge that help balance body fluids, support nerve signals, and control muscle contractions including the heartbeat.',
    example:
      'Basic Metabolic Panels (BMP) routinely measure sodium, potassium, chloride, and bicarbonate.',
    educationalNote:
      'The kidneys play a major role in keeping electrolyte levels tightly balanced.',
  },
  {
    id: 'bilirubin',
    term: 'Bilirubin',
    abbreviation: 'TBil',
    category: 'Organ Function',
    typicalUnits: 'mg/dL or umol/L',
    simpleDefinition:
      'A yellowish pigment formed when old red blood cells are naturally broken down; the liver processes it so it can leave the body in bile.',
    example:
      'Total bilirubin is included on liver panels to evaluate how well the liver processes and clears bile pigments.',
    educationalNote:
      'Very high bilirubin levels can cause yellowing of the skin or eyes (jaundice).',
  },
];
