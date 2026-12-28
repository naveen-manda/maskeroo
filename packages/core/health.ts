// Health details tied to a person. General medical questions are left alone.
import type { Find, Rule } from './types';

const CONDITION = [
  'HIV', 'AIDS', '(?:[a-z]+ )?cancer', '(?:type [12] |gestational )?diabetes', 'depression', 'anxiety disorder', 'bipolar disorder',
  'schizophrenia', 'epilepsy', 'hepatitis(?: [ABC])?', 'tuberculosis', 'hypertension', 'asthma', 'PTSD', 'ADHD', 'OCD', 'autism', 'dementia',
  "(?:early[- ](?:onset )?)?alzheimer['’]?s", "parkinson(?:['’]?s)?", 'multiple sclerosis', 'sickle cell(?: (?:disease|crisis|an[ae]+mia))?',
  'panic attacks?', 'insomnia', 'migraines?', 'arthritis', '(?:[a-z]+ )?allergy', 'herniated disc', 'kidney (?:disease|failure)',
  'heart (?:disease|failure)', 'eating disorder', 'anorexia', 'bulimia', 'endometriosis', 'PCOS',
].join('|');

const MEDICINE = [
  'metformin', 'insulin', 'warfarin', 'heparin', 'apixaban', 'rivaroxaban', 'letrozole', 'tamoxifen', 'atorvastatin', 'rosuvastatin',
  'amlodipine', 'lisinopril', 'enalapril', 'ramipril', 'losartan', 'levothyroxine', 'salbutamol', 'albuterol', 'sertraline', 'fluoxetine',
  'escitalopram', 'citalopram', 'alprazolam', 'clonazepam', 'diazepam', 'lithium carbonate', 'olanzapine', 'quetiapine', 'risperidone',
  'methotrexate', 'prednisolone', 'gabapentin', 'pregabalin', 'semaglutide', 'tramadol', 'oxycodone', 'morphine', 'fentanyl', 'methadone',
  'buprenorphine', 'naltrexone', 'adderall', 'ritalin', 'methylphenidate', 'tacrolimus', 'antiretroviral',
].join('|');

const re = (source: string) => new RegExp(source, 'gi');

export const HEALTH_RULES: Rule[] = [
  { type: 'HEALTH', re: /(?:diagnos(?:is|ed)(?: with)?|suffer(?:s|ing)? from|treated for|tested positive for|allergic to|allerg(?:y|ies)|medical condition|medical history|prescribed|medications?|blood (?:group|type))\b[ \t]*(?::|is|-)?[ \t]*((?:A|B|AB|O)[+-](?!\w)|[A-Za-z][A-Za-z0-9'() -]{2,48}?)(?=[.,;\n"]|$| and | since | last | in | for | on )/gim },
  // A condition counts when the words before it point at someone.
  { type: 'HEALTH', re: re(`\\b(?:has|have|had|reports|my|his|her|hat|presenta|living with|lives with|struggling with|dealing with|treatment for|surgery for)[ \\t]+(?:(?:a|an|another|severe|mild|chronic)[ \\t]+){0,2}(${CONDITION})\\b`) },
  { type: 'HEALTH', re: /\b(HIV[- ](?:positive|negative)|pregnant|pregnancy|miscarriage|chemotherapy|dialysis)\b/gi },
  // A scan or a "history of" only counts when a medical word follows.
  { type: 'HEALTH', re: /\bhistory of[ \t]+((?:(?!the\b|an?\b)[a-z-]+[ \t]+){0,2}?(?:strokes?|seizures?|heart (?:attacks?|disease|failure)|kidney (?:disease|stones)|liver disease|migraines?|anxiety|depression|self[- ]harm|suicide attempts?|substance (?:abuse|use)|alcoholism|addiction|miscarriages?|blood clots?|psychosis|[a-z]+(?:itis|sclerosis|fibrosis|thrombosis|ectomy))\b)/gi },
  { type: 'HEALTH', re: /\bbiopsy (?:came back as|shows|showed|confirms|confirmed)[ \t]+((?:[A-Za-z][\w-]*)(?:[ \t]+(?!and\b|in\b|on\b|with\b|since\b)[A-Za-z][\w-]*){0,3})/gi },
  { type: 'HEALTH', re: /\b(?:MRI|CT|x-ray|ultrasound|scan)(?:[ \t]+scan)?[ \t]+(?:shows|showed|confirms|confirmed|reveals|revealed)[ \t]+((?:[\w/-]+[ \t]+){0,7}?(?:tears?|fractures?|tumou?rs?|mass|lesions?|herniation|cysts?|nodules?|clots?|bleed(?:ing)?|aneurysm|stenosis|metastas[ie]s|infarct))\b/gi },
  { type: 'HEALTH', re: /\b(?:following|after|recovering from|undergoing|underwent|scheduled for|procedure[ \t]*:)[ \t]+(?:(?:a|an|his|her)[ \t]+)?((?:[a-z]+[ \t]+){0,2}?(?:surgery|[a-z]{3,}ectomy|[a-z]+plasty))\b/gi },
  { type: 'HEALTH', re: /\b(?:LDL|HDL|glucose|cholesterol|triglycerides|creatinine|h[ae]+moglobin|TSH|PSA|blood pressure|BP|HbA1c)(?:[ \t]+level)?[ \t]*(?::|=|\bof\b|\bis\b)[ \t]*(\d+(?:\.\d+)?(?:\/\d+)?(?:[ \t]?(?:mg\/dL|mmol\/L|g\/dL|mmHg|ng\/mL|%))?)/gi, ok: (s) => /[a-z%/]/i.test(s) },
  { type: 'HEALTH', re: /\b(?:(?:[a-z]+ )?(?:carcinoma|lymphoma|leukemia|melanoma|fibrillation|herniation|neuropathy)|IVF(?: treatment| cycle)?|chemo|radiotherapy|abortion|hysterectomy|mastectomy|bipolar|schizophrenia|HbA1c(?:[ \t]*(?:of|:|=)?[ \t]*\d+(?:\.\d+)?%?)?)\b/gi },
  { type: 'HEALTH', re: /(?<![\p{L}])(enceinte(?: de \d+ semaines)?|diab[èe]te gestationnel|hipertensi[óo]n|embarazada|schwanger)(?![\p{L}])/giu },
  { type: 'HEALTH', re: /\b(?:Herr|Frau)[ \t]+\p{Lu}\p{Ll}+[ \t]+hat[ \t]+(\p{Lu}\p{Ll}{5,})/gu },
  // A medicine name is private when it is tied to a person or a dose.
  { type: 'HEALTH', re: re(`(?:\\b(?:takes?|taking|took|toma|on|starts?|started|starting|stopped|prescribed|needs|refill (?:of|for)|dose of|my|his|her)[ \\t]+(?:\\d+[ \\t]?(?:mg|mcg|units)[ \\t]+(?:of[ \\t]+)?)?)(${MEDICINE})\\b`) },
  { type: 'HEALTH', re: re(`\\b(${MEDICINE})(?=[ \\t]*\\d+(?:\\.\\d+)?[ \\t]*(?:mg|mcg|ml|units|IU)\\b)`) },
];

/** In notes about a particular person, every condition and medicine is theirs. */
const ABOUT_SOMEONE = /\bpatient[ \t]*:|\bpaciente\b|\bPt[ \t]*:|\bDx[ \t]*:|diagnosed with|lab results|session \d+ notes|insurance claim|sick (?:leave|note)|HR (?:note|confidential)|discharge summary|disclosed (?:he|she|they) ha|\bthe patient\b|\b(?:medical|health)(?: (?:notes?|conditions?|history|information))?[ \t]*:/i;

export function healthFinds(text: string): Find[] {
  if (!ABOUT_SOMEONE.test(text)) return [];
  return [...text.matchAll(re(`\\b(?:${CONDITION}|${MEDICINE})\\b`))].map((m) => ({ start: m.index, end: m.index + m[0].length, type: 'HEALTH', value: m[0] }));
}
