/**
 * Published papers from the CV. Two of its 39 entries are left out: 26 repeats
 * 22, and 18 is an early draft of 29. Every link was checked against its title.
 */
import type { Lang } from '../lib/cairo';

export const TOPICS = ['hepatitis', 'scarring', 'infection', 'covid'] as const;
export type Topic = (typeof TOPICS)[number];

export interface Paper {
  /** Number in the CV. */
  n: number;
  year: number;
  topic: Topic;
  title: string;
  journal: string;
  doi?: string;
  /** A large international trial he took part in, with many other doctors. */
  trial?: true;
}

export const PAPERS: Paper[] = [
  { n: 1, year: 2007, topic: 'infection', title: 'Multidrug resistant typhoid fever in Egypt', journal: 'Egyptian Journal of Medical Laboratory Sciences' },
  { n: 2, year: 2008, topic: 'hepatitis', title: 'Evaluation of some trace elements in sera of patients with chronic hepatitis C virus before and after interferon therapy', journal: 'Ain Shams Medical Journal' },
  { n: 3, year: 2009, topic: 'hepatitis', title: 'Development of insulin-dependent diabetes mellitus in patients with chronic hepatitis C virus after treatment with peg-interferon plus ribavirin', journal: 'Scientific Journal of Al-Azhar Medical Faculty (Girls)' },
  { n: 4, year: 2010, topic: 'hepatitis', title: 'Chronic hepatitis C virus-associated cryoglobulinemia and its possible impact on the skin in Egyptian patients', journal: 'The Egyptian Journal of Hospital Medicine' },
  { n: 5, year: 2010, topic: 'scarring', title: 'Clinical value of screening serum squamous cell carcinoma antigen for HCC', journal: 'The Egyptian Journal of Hospital Medicine' },
  { n: 6, year: 2010, topic: 'scarring', title: 'Young adult with liver cirrhosis, portal vein thrombosis: a reported case of alfa-1 antitrypsin deficiency', journal: 'The Egyptian Journal of Hospital Medicine' },
  { n: 7, year: 2011, topic: 'scarring', title: 'Evaluation of circulating endoglin concentration in serum of patients with liver cirrhosis and hepatocellular carcinoma', journal: 'Scientific Journal of Al-Azhar Medical Faculty (Girls)' },
  { n: 8, year: 2012, topic: 'scarring', title: 'Laparoscopic cholecystectomy in liver cirrhosis patients: an Egyptian experience', journal: 'Surgical Practice' },
  { n: 9, year: 2012, topic: 'infection', title: 'Gram negative bacillary meningitis in two Egyptian fever hospitals: a prospective study', journal: 'Egyptian Journal of Biomedical Sciences' },
  { n: 10, year: 2012, topic: 'hepatitis', title: 'Sustained virological response to combined antiviral therapy in adult Egyptian patients with chronic hepatitis C infection and advanced degree of liver fibrosis', journal: 'Scientific Medical Journal' },
  { n: 11, year: 2013, topic: 'hepatitis', title: 'Effect of HCV treatment on circulating pituitary hormones', journal: 'Journal of Gastroenterology and Hepatology Research' },
  { n: 12, year: 2014, topic: 'hepatitis', title: 'Hepatitis C virus infection and risk of coronary heart diseases', journal: 'Clinical Medicine Research' },
  { n: 13, year: 2014, topic: 'hepatitis', title: 'Protein kinase expression as a predictive factor for interferon response in chronic hepatitis C patients', journal: 'Journal of Advanced Research' },
  { n: 14, year: 2014, topic: 'hepatitis', title: 'Vitamin D and IL28B genotyping as predictors for antiviral therapy: a retrospective study in Egyptian HCV genotype 4a', journal: 'Tropical Journal of Pharmaceutical Research' },
  { n: 15, year: 2014, topic: 'infection', title: 'Presentation, prognostic factors and outcome of acute septic meningitis in an Egyptian fever hospital', journal: 'Indian Journal of Scientific Research and Technology' },
  { n: 16, year: 2017, topic: 'scarring', title: 'CD14 and TIMP-1 as predictive biomarkers of extensive liver fibrosis in Egyptian HCV-patients', journal: 'International Journal of Biosciences', doi: '10.12692/ijb/10.4.66-80' },
  { n: 17, year: 2017, topic: 'hepatitis', title: 'ITPA gene polymorphism (94C>A) effects on ribavirin-induced anemia during therapy in Egyptian patients with chronic hepatitis C', journal: 'Journal of Medical Virology' },
  { n: 19, year: 2021, topic: 'covid', title: 'COVID-19 in Egyptian children: a multicenter study', journal: 'Journal of Pediatric Infectious Diseases', doi: '10.1055/s-0040-1722284' },
  { n: 20, year: 2021, topic: 'covid', title: 'Management of liver disease patients in different clinical situations during COVID-19 pandemic', journal: 'Egyptian Liver Journal', doi: '10.1186/s43066-021-00091-x' },
  { n: 21, year: 2021, topic: 'covid', title: 'Utility of lung ultrasound in decision making to prioritize hospital admission for COVID-19 patients: a developing country perspective', journal: 'Current Medical Imaging', doi: '10.2174/1573405617666210506164243' },
  { n: 22, year: 2021, topic: 'covid', title: 'Clinical evaluation of pregnant women with SARS-CoV-2 pneumonia: a real-life study from Egypt', journal: 'Journal of the Egyptian Public Health Association', doi: '10.1186/s42506-021-00092-z' },
  { n: 23, year: 2021, topic: 'covid', title: 'Predictors for severity of SARS-CoV-2 infection among healthcare workers', journal: 'Journal of Multidisciplinary Healthcare', doi: '10.2147/JMDH.S335226' },
  { n: 24, year: 2021, topic: 'scarring', title: 'Rifaximin microbial resistance and its efficacy and safety as a secondary prophylaxis of hepatic encephalopathy in patients with hepatitis C virus-related cirrhosis', journal: 'International Journal of Clinical Practice', doi: '10.1111/ijcp.14807' },
  { n: 25, year: 2021, topic: 'covid', title: 'Demographic and clinical features associated with in-hospital mortality in Egyptian COVID-19 patients: a retrospective cohort study', journal: 'Open Access Macedonian Journal of Medical Sciences', doi: '10.3889/oamjms.2021.7226' },
  { n: 27, year: 2022, topic: 'covid', title: 'Clinical and hematological characteristics of COVID-19 at presentation: Egyptian multicenter descriptive study', journal: 'International Journal of Medical Arts' },
  { n: 28, year: 2022, topic: 'covid', title: 'Egyptian consensus on the role of lung ultrasonography during the coronavirus disease 2019 pandemic', journal: 'Infection and Drug Resistance' },
  { n: 29, year: 2020, topic: 'covid', title: 'Repurposed antiviral drugs for Covid-19: interim WHO Solidarity trial results', journal: 'New England Journal of Medicine', doi: '10.1056/NEJMoa2023184', trial: true },
  { n: 30, year: 2022, topic: 'covid', title: 'Triggers for acceptance of COVID-19 vaccination: a community-based study', journal: 'Recent Advances in Anti-Infective Drug Discovery' },
  { n: 31, year: 2022, topic: 'covid', title: 'Colchicine and aspirin in community patients with COVID-19 (ACT): an open-label, factorial, randomised, controlled trial', journal: 'The Lancet Respiratory Medicine', doi: '10.1016/S2213-2600(22)00299-5', trial: true },
  { n: 32, year: 2022, topic: 'covid', title: 'Colchicine and the combination of rivaroxaban and aspirin in patients hospitalised with COVID-19 (ACT): an open-label, factorial, randomised, controlled trial', journal: 'The Lancet Respiratory Medicine', doi: '10.1016/S2213-2600(22)00298-3', trial: true },
  { n: 33, year: 2023, topic: 'scarring', title: 'Evaluation of miRNA-7, miRNA-10 and miRNA-21 as diagnostic non-invasive biomarkers of hepatocellular carcinoma', journal: 'Clinical and Experimental Hepatology', doi: '10.5114/ceh.2023.130547' },
  { n: 34, year: 2023, topic: 'covid', title: 'Hemofiltration as an alternative for IL-6 inhibitors in COVID-19 cytokines storm associated with underlying bacterial infections: a review article', journal: 'Infectious Disorders - Drug Targets', doi: '10.2174/1871526523666230502143507' },
  { n: 35, year: 2023, topic: 'covid', title: 'Extra corporeal therapy in critically ill COVID-19 patients: is it the savior?', journal: 'Journal of Advanced Research', doi: '10.1016/j.jare.2023.09.020' },
  { n: 36, year: 2023, topic: 'covid', title: 'Estimation of serum pre-albumin in COVID-19 Egyptian patients', journal: 'Al-Azhar University Journal for Research and Studies' },
  { n: 37, year: 2024, topic: 'hepatitis', title: 'Effect of treatment of chronic hepatitis C virus patients with direct-acting anti-retroviral drugs on semen and hormonal parameters', journal: 'Clinical and Experimental Reproductive Medicine', doi: '10.5653/cerm.2023.06772' },
  { n: 38, year: 2024, topic: 'scarring', title: 'Clinical significance of red distribution width to platelet ratio in evaluation of hepatic fibrosis in metabolic dysfunction associated fatty liver disease', journal: 'Al-Azhar International Medical Journal', doi: '10.58675/2682-339X.2487' },
  { n: 39, year: 2024, topic: 'scarring', title: 'Covert hepatic encephalopathy: a neglected topic, a narrative review', journal: 'Egyptian Liver Journal', doi: '10.1186/s43066-024-00364-1' },
];

/** National treatment guidelines he worked on. */
export const GUIDELINES: { title: Record<Lang, string>; by: Record<Lang, string>; link?: string }[] = [
  {
    title: { ar: 'استخدام مضادات الميكروبات في العدوى المقاومة لعدة أدوية', en: 'Antimicrobial use in infections with multi-drug resistant organisms' },
    by: { ar: 'هيئة الدواء المصرية، ٢٠٢٤', en: 'Egyptian Drug Authority, 2024' },
    link: 'https://www.edaegypt.gov.eg/media/me5bwkal/guide-line-national-guidance-for-antimicrobial-use-in-infections-mdros.pdf',
  },
  {
    title: { ar: 'ترشيد الجمع بين مضادات الميكروبات المتشابهة', en: 'Rational use of duplicate antimicrobial therapy' },
    by: { ar: 'هيئة الدواء المصرية، ٢٠٢٤', en: 'Egyptian Drug Authority, 2024' },
    link: 'https://edaegypt.gov.eg/media/yvsalsgc/national-guidance-for-the-rational-use-of-duplicate.pdf',
  },
  {
    title: { ar: 'مضادات الميكروبات في عدوى الجلد والأنسجة الرخوة', en: 'Antimicrobials for skin and soft tissue infection' },
    by: { ar: 'هيئة الدواء المصرية', en: 'Egyptian Drug Authority' },
    link: 'https://www.edaegypt.gov.eg/media/wvqldwxa/guidance-for-the-use-of-antibiotics-in-skin.pdf',
  },
  {
    title: { ar: 'استخدام مضادات الفطريات', en: 'Antifungal use' },
    by: { ar: 'هيئة الدواء المصرية', en: 'Egyptian Drug Authority' },
  },
  {
    title: { ar: 'الرعاية والعلاج والوقاية من فيروس نقص المناعة البشري', en: 'Clinical care and antiretroviral drugs for treating and preventing HIV infection' },
    by: { ar: 'اللجنة العلمية المصرية للإيدز، ٢٠٢١', en: 'Egypt’s HIV Scientific Committee, 2021' },
  },
  {
    title: { ar: 'بروتوكول علاج مرضى كوفيد ١٩', en: 'Management protocol for COVID-19 patients' },
    by: { ar: 'وزارة الصحة والسكان، ٢٠٢٠', en: 'Ministry of Health and Population, 2020' },
  },
  {
    title: { ar: 'علاج كوفيد ١٩ لأصحاب الحالات المرضية الخاصة', en: 'COVID-19 patients with special medical conditions' },
    by: { ar: 'وزارة الصحة والسكان، ٢٠٢٠', en: 'Ministry of Health and Population, 2020' },
  },
  {
    title: { ar: 'علاج الأمراض المعدية', en: 'Management of infectious diseases' },
    by: { ar: 'الإدارة العامة لمستشفيات الحميات، وزارة الصحة والسكان', en: 'General Directorate of Fever Hospitals, Ministry of Health and Population' },
  },
];

export const research = {
  ar: {
    heading: 'الأبحاث',
    lead: 'أبحاث كتبها د. أمين أو شارك فيها، من ٢٠٠٧ إلى ٢٠٢٤. كل خلية بحث منشور.',
    trials: 'منها ثلاث تجارب دولية كبيرة شارك فيها، نُشرت في مجلة نيو إنجلاند الطبية ومجلة لانسيت للأمراض التنفسية.',
    topics: { hepatitis: 'فيروس سي', scarring: 'التليف وسرطان الكبد', infection: 'الحميات والعدوى', covid: 'كوفيد ١٩' },
    list: 'كل الأبحاث والأدلة',
    open: 'افتح البحث',
    guidelines: 'أدلة علاجية وطنية شارك في إعدادها',
    guidelineCount: '٨ أدلة',
    orcid: 'سجله العلمي على ORCID',
  },
  en: {
    heading: 'Research',
    lead: 'Papers Dr. Amin wrote or took part in, from 2007 to 2024. Each cell is one published paper.',
    trials: 'Three are large international trials he took part in, published in the New England Journal of Medicine and The Lancet Respiratory Medicine.',
    topics: { hepatitis: 'Hepatitis C', scarring: 'Scarring and liver cancer', infection: 'Fevers and infections', covid: 'COVID-19' },
    list: 'All papers and guidelines',
    open: 'Open the paper',
    guidelines: 'National treatment guidelines he worked on',
    guidelineCount: '8 guidelines',
    orcid: 'His record on ORCID',
  },
} as const satisfies Record<Lang, unknown>;
