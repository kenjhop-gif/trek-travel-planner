import { CuratedPhrase } from "./types";

const PHRASEBOOKS: Record<string, CuratedPhrase[]> = {
  pt: [
    { id: "pt-1", category: "Basics", english: "Hello / Good morning", local_text: "Olá / Bom dia", phonetic: "oh-LAH / bohm DEE-ah" },
    { id: "pt-2", category: "Basics", english: "Please", local_text: "Por favor", phonetic: "poor fah-VOR" },
    { id: "pt-3", category: "Basics", english: "Thank you", local_text: "Obrigado / Obrigada", phonetic: "oh-bree-GAH-doo" },
    { id: "pt-4", category: "Basics", english: "Excuse me / Sorry", local_text: "Com licença / Desculpe", phonetic: "kohm lee-SEN-sah" },
    { id: "pt-5", category: "Basics", english: "Do you speak English?", local_text: "Fala inglês?", phonetic: "FAH-lah een-GLESH" },
    { id: "pt-6", category: "Dining", english: "A table for two, please", local_text: "Uma mesa para dois, por favor", phonetic: "OO-mah MEH-zah PAH-rah doysh" },
    { id: "pt-7", category: "Dining", english: "The bill, please", local_text: "A conta, por favor", phonetic: "ah KOHN-tah poor fah-VOR" },
    { id: "pt-8", category: "Dining", english: "Sparkling / Still water", local_text: "Água com gás / sem gás", phonetic: "AH-gwah kohm gash / saym gash" },
    { id: "pt-9", category: "Dining", english: "It was delicious", local_text: "Estava delicioso", phonetic: "esh-TAH-vah deh-lee-see-OH-zoo" },
    { id: "pt-10", category: "Getting Around", english: "Where is the train station?", local_text: "Onde fica a estação de comboios?", phonetic: "OHN-deh FEE-kah ah esh-tah-SOWN" },
    { id: "pt-11", category: "Getting Around", english: "One ticket to Sintra", local_text: "Um bilhete para Sintra", phonetic: "oom bee-LYEH-teh PAH-rah SEEN-trah" },
    { id: "pt-12", category: "Getting Around", english: "How much is this?", local_text: "Quanto custa isto?", phonetic: "KWAHN-too KOOSH-tah EESH-too" },
    { id: "pt-13", category: "Emergencies", english: "I need a doctor", local_text: "Preciso de um médico", phonetic: "preh-SEE-zoo deh oom MEH-dee-koo" },
    { id: "pt-14", category: "Emergencies", english: "Where is the pharmacy?", local_text: "Onde fica a farmácia?", phonetic: "OHN-deh FEE-kah ah far-MAH-syah" },
    { id: "pt-15", category: "Emergencies", english: "Help, please!", local_text: "Socorro, por favor!", phonetic: "soh-KOH-hoo poor fah-VOR" },
  ],
  ja: [
    { id: "ja-1", category: "Basics", english: "Hello", local_text: "こんにちは", phonetic: "kon-nee-chee-wah" },
    { id: "ja-2", category: "Basics", english: "Thank you very much", local_text: "ありがとうございます", phonetic: "ah-ree-gah-toh go-zai-mas" },
    { id: "ja-3", category: "Basics", english: "Excuse me / Sorry", local_text: "すみません", phonetic: "soo-mee-mah-sen" },
    { id: "ja-4", category: "Basics", english: "Please", local_text: "お願いします", phonetic: "oh-neh-gai-shee-mas" },
    { id: "ja-5", category: "Basics", english: "Do you speak English?", local_text: "英語を話せますか？", phonetic: "ei-go oh hah-nah-seh-mas-kah" },
    { id: "ja-6", category: "Dining", english: "A table for two, please", local_text: "二人です", phonetic: "foo-tah-ree des" },
    { id: "ja-7", category: "Dining", english: "The check, please", local_text: "お会計をお願いします", phonetic: "oh-kai-kei oh oh-neh-gai-shee-mas" },
    { id: "ja-8", category: "Dining", english: "Delicious!", local_text: "おいしいです", phonetic: "oy-shee des" },
    { id: "ja-9", category: "Dining", english: "Water, please", local_text: "お水をください", phonetic: "oh-mee-zoo oh koo-dah-sai" },
    { id: "ja-10", category: "Getting Around", english: "Where is the station?", local_text: "駅はどこですか？", phonetic: "eh-kee wah doh-ko des-kah" },
    { id: "ja-11", category: "Getting Around", english: "How much is this?", local_text: "これはいくらですか？", phonetic: "ko-reh wah ee-koo-rah des-kah" },
    { id: "ja-12", category: "Getting Around", english: "Left / Right / Straight", local_text: "左 / 右 / まっすぐ", phonetic: "hee-dah-ree / mee-gee / mas-soo-goo" },
    { id: "ja-13", category: "Emergencies", english: "Please help!", local_text: "助けてください！", phonetic: "tah-soo-keh-teh koo-dah-sai" },
    { id: "ja-14", category: "Emergencies", english: "Where is the hospital?", local_text: "病院はどこですか？", phonetic: "byoh-een wah doh-ko des-kah" },
  ],
  fr: [
    { id: "fr-1", category: "Basics", english: "Hello / Good day", local_text: "Bonjour", phonetic: "bohn-ZHOOR" },
    { id: "fr-2", category: "Basics", english: "Please", local_text: "S'il vous plaît", phonetic: "seel voo PLEH" },
    { id: "fr-3", category: "Basics", english: "Thank you", local_text: "Merci beaucoup", phonetic: "mehr-SEE boh-KOO" },
    { id: "fr-4", category: "Basics", english: "Excuse me", local_text: "Excusez-moi", phonetic: "ex-kyoo-zay MWAH" },
    { id: "fr-5", category: "Dining", english: "The bill, please", local_text: "L'addition, s'il vous plaît", phonetic: "lah-dee-SYOHN seel voo PLEH" },
    { id: "fr-6", category: "Dining", english: "A carafe of water", local_text: "Une carafe d'eau", phonetic: "oon kah-RAHF doh" },
    { id: "fr-7", category: "Getting Around", english: "Where is the metro?", local_text: "Où est le métro ?", phonetic: "oo eh luh MAY-troh" },
    { id: "fr-8", category: "Getting Around", english: "One ticket, please", local_text: "Un billet, s'il vous plaît", phonetic: "uhn bee-YEH" },
    { id: "fr-9", category: "Emergencies", english: "I need help", local_text: "J'ai besoin d'aide", phonetic: "zhay buh-ZWAN dehd" },
    { id: "fr-10", category: "Emergencies", english: "Where is the pharmacy?", local_text: "Où est la pharmacie ?", phonetic: "oo eh lah far-mah-SEE" },
  ],
  es: [
    { id: "es-1", category: "Basics", english: "Hello / Good morning", local_text: "Hola / Buenos días", phonetic: "OH-lah / BWEH-nohs DEE-ahs" },
    { id: "es-2", category: "Basics", english: "Please", local_text: "Por favor", phonetic: "por fah-VOR" },
    { id: "es-3", category: "Basics", english: "Thank you", local_text: "Muchas gracias", phonetic: "MOO-chahs GRAH-syahs" },
    { id: "es-4", category: "Basics", english: "Excuse me", local_text: "Disculpe", phonetic: "dees-KOOL-peh" },
    { id: "es-5", category: "Dining", english: "The check, please", local_text: "La cuenta, por favor", phonetic: "lah KWEN-tah por fah-VOR" },
    { id: "es-6", category: "Dining", english: "A table for two", local_text: "Una mesa para dos", phonetic: "OO-nah MEH-sah PAH-rah dohs" },
    { id: "es-7", category: "Getting Around", english: "Where is the station?", local_text: "¿Dónde está la estación?", phonetic: "DOHN-deh ehs-TAH lah ehs-tah-SYOHN" },
    { id: "es-8", category: "Getting Around", english: "How much does this cost?", local_text: "¿Cuánto cuesta esto?", phonetic: "KWAHN-toh KWES-tah EHS-toh" },
    { id: "es-9", category: "Emergencies", english: "I need a doctor", local_text: "Necesito un médico", phonetic: "neh-seh-SEE-toh oon MEH-dee-koh" },
    { id: "es-10", category: "Emergencies", english: "Help!", local_text: "¡Ayuda, por favor!", phonetic: "ah-YOO-dah por fah-VOR" },
  ],
  it: [
    { id: "it-1", category: "Basics", english: "Hello / Good day", local_text: "Ciao / Buongiorno", phonetic: "CHOW / bwon-JOR-noh" },
    { id: "it-2", category: "Basics", english: "Please", local_text: "Per favore", phonetic: "pehr fah-VOH-reh" },
    { id: "it-3", category: "Basics", english: "Thank you", local_text: "Grazie mille", phonetic: "GRAHT-syeh MEEL-leh" },
    { id: "it-4", category: "Basics", english: "Excuse me", local_text: "Mi scusi", phonetic: "mee SKOO-zee" },
    { id: "it-5", category: "Dining", english: "The bill, please", local_text: "Il conto, per favore", phonetic: "eel KOHN-toh pehr fah-VOH-reh" },
    { id: "it-6", category: "Dining", english: "Still / Sparkling water", local_text: "Acqua naturale / frizzante", phonetic: "AH-kwah nah-too-RAH-leh / freet-ZAHN-teh" },
    { id: "it-7", category: "Getting Around", english: "Where is the train station?", local_text: "Dov'è la stazione?", phonetic: "doh-VEH lah staht-SYOH-neh" },
    { id: "it-8", category: "Getting Around", english: "How much is it?", local_text: "Quanto costa?", phonetic: "KWAHN-toh KOH-stah" },
    { id: "it-9", category: "Emergencies", english: "Where is the pharmacy?", local_text: "Dov'è la farmacia?", phonetic: "doh-VEH lah far-mah-CHEE-ah" },
    { id: "it-10", category: "Emergencies", english: "I need help", local_text: "Ho bisogno di aiuto", phonetic: "oh bee-ZOHN-yoh dee ah-YOO-toh" },
  ],
  de: [
    { id: "de-1", category: "Basics", english: "Hello", local_text: "Hallo / Guten Tag", phonetic: "HAH-loh / GOO-ten tahk" },
    { id: "de-2", category: "Basics", english: "Please", local_text: "Bitte", phonetic: "BIH-teh" },
    { id: "de-3", category: "Basics", english: "Thank you", local_text: "Danke schön", phonetic: "DAHN-keh shurn" },
    { id: "de-4", category: "Dining", english: "The bill, please", local_text: "Die Rechnung, bitte", phonetic: "dee REKH-noong BIH-teh" },
    { id: "de-5", category: "Getting Around", english: "Where is the station?", local_text: "Wo ist der Bahnhof?", phonetic: "voh ist dair BAHN-hohf" },
    { id: "de-6", category: "Emergencies", english: "I need a doctor", local_text: "Ich brauche einen Arzt", phonetic: "ikh BROW-kheh EYE-nen artst" },
  ],
  is: [
    { id: "is-1", category: "Basics", english: "Hello", local_text: "Halló / Góðan daginn", phonetic: "hah-LOH / GOH-than DAH-yin" },
    { id: "is-2", category: "Basics", english: "Thank you", local_text: "Takk fyrir", phonetic: "tahk FIH-rir" },
    { id: "is-3", category: "Basics", english: "Excuse me", local_text: "Afsakið", phonetic: "AHV-sah-kith" },
    { id: "is-4", category: "Dining", english: "The bill, please", local_text: "Reikninginn, takk", phonetic: "RAYK-ning-in tahk" },
    { id: "is-5", category: "Getting Around", english: "Where is the bus stop?", local_text: "Hvar er strætóstoppistöðin?", phonetic: "kvar ehr STRY-toh" },
    { id: "is-6", category: "Emergencies", english: "Help, please", local_text: "Hjálp, takk", phonetic: "hyowlp tahk" },
  ],
  en: [
    { id: "en-1", category: "Basics", english: "Where is the nearest transit stop?", local_text: "Could you point me to the nearest transit stop?", phonetic: "Standard English" },
    { id: "en-2", category: "Dining", english: "Could we get the check?", local_text: "Could we have the bill when you have a moment?", phonetic: "Standard English" },
    { id: "en-3", category: "Getting Around", english: "Is there a scenic route?", local_text: "Is there a walking path or scenic route nearby?", phonetic: "Standard English" },
    { id: "en-4", category: "Emergencies", english: "Emergency number", local_text: "911 (North America) / 112 (EU) / 999 (UK)", phonetic: "Keep local emergency number saved" },
  ],
};

const LANGUAGE_NAMES: Record<string, string> = {
  pt: "Portuguese",
  ja: "Japanese",
  fr: "French",
  es: "Spanish",
  it: "Italian",
  de: "German",
  is: "Icelandic",
  en: "English",
};

export function getCuratedPhrases(bcp47: string): CuratedPhrase[] {
  const prefix = (bcp47 || "en").split("-")[0].toLowerCase();
  return PHRASEBOOKS[prefix] ?? PHRASEBOOKS.en;
}

export function getLanguageDisplayName(bcp47: string): string {
  const prefix = (bcp47 || "en").split("-")[0].toLowerCase();
  return LANGUAGE_NAMES[prefix] ?? bcp47;
}
