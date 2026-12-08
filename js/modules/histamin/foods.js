// Histamin-Verträglichkeit: Lebensmittel, typische Gerichte und die Auswertung.
//
// Bewertung angelehnt an gängige Verträglichkeitslisten (v. a. SIGHI):
//   0 gut verträglich · 1 mit Vorsicht · 2 eher meiden · 3 meiden
// Gründe (flags):
//   H histaminreich · A andere biogene Amine · L Histamin-Liberator · B hemmt den Abbau (DAO)
// Histamingehalt (h): 0 kaum · 1 gering · 2 mittel · 3 hoch. Das ist etwas anderes als die
// Verträglichkeit: Tomaten enthalten wenig Histamin, setzen aber körpereigenes frei.
// Alle Angaben sind grobe Richtwerte für übliche Mengen. Verträglichkeit ist individuell.

export const LEVELS = [
  { id: 0, label: 'Gut verträglich', short: 'Gut', tone: 'ok', advice: 'Unbedenklich, solange es frisch zubereitet ist.' },
  { id: 1, label: 'Mit Vorsicht', short: 'Vorsicht', tone: 'mid', advice: 'Kleine Mengen gehen oft, individuell austesten.' },
  { id: 2, label: 'Eher meiden', short: 'Eher nicht', tone: 'high', advice: 'Löst häufig Beschwerden aus. Wenn, dann nur wenig und nicht mit anderen Auslösern kombinieren.' },
  { id: 3, label: 'Meiden', short: 'Meiden', tone: 'bad', advice: 'Sehr wahrscheinlich unverträglich. Besser weglassen oder ersetzen.' },
];

export const CONTENT = ['kaum', 'gering', 'mittel', 'hoch'];

export const FLAGS = {
  H: 'enthält viel Histamin',
  A: 'enthält andere biogene Amine',
  L: 'setzt körpereigenes Histamin frei',
  B: 'hemmt den Histaminabbau',
};

// [Name, Stufe, Gründe, Gehalt, Kategorie, Suchbegriffe (|), Hinweis, typischer Gehalt]
const RAW = [
  // ---------------------------------------------------------------- Beilagen & Getreide
  ['Reis', 0, '', 0, 'Beilagen', 'jasminreis|basmati|basmatireis|weisser reis|nasi|khao|gedampfter reis|steamed rice|rice', 'Frisch gekocht. Reis vom Vortag (z. B. für gebratenen Reis) ist weniger gut.'],
  ['Klebreis', 0, '', 0, 'Beilagen', 'sticky rice|khao niao|klebereis'],
  ['Reisnudeln', 0, '', 0, 'Beilagen', 'reisbandnudeln|sen lek|sen yai|kway teow|rice noodles|bihun|bee hoon|vermicelli'],
  ['Glasnudeln', 0, '', 0, 'Beilagen', 'woon sen|mungbohnennudeln|glass noodles'],
  ['Eiernudeln', 0, '', 0, 'Beilagen', 'mie|ba mee|bami|egg noodles|instantnudeln|mama'],
  ['Nudeln', 0, '', 0, 'Beilagen', 'pasta|spaghetti|penne|weizennudeln|udon'],
  ['Kartoffeln', 0, '', 0, 'Beilagen', 'kartoffel|potato|potatoes|pommes|kartoffelpuree|bratkartoffeln'],
  ['Süßkartoffel', 0, '', 0, 'Beilagen', 'susskartoffeln|sweet potato'],
  ['Haferflocken', 0, '', 0, 'Beilagen', 'hafer|porridge|oatmeal|oats|haferbrei'],
  ['Brot (Hefe)', 0, '', 0, 'Beilagen', 'brot|toast|brotchen|weissbrot|baguette|bread|bun|sandwichbrot|wrap|tortilla'],
  ['Sauerteigbrot', 1, 'H', 1, 'Beilagen', 'sauerteig|roggenbrot|sourdough'],
  ['Roti', 0, '', 0, 'Beilagen', 'paratha|roti canai|chapati|fladenbrot'],
  ['Mais', 0, '', 0, 'Beilagen', 'maiskolben|corn|zuckermais'],
  ['Quinoa', 0, '', 0, 'Beilagen', ''],
  ['Hirse', 0, '', 0, 'Beilagen', ''],
  ['Tapioka', 0, '', 0, 'Beilagen', 'tapiokaperlen|bubble tea perlen|sago|maniok|cassava'],
  ['Müsli', 1, '', 0, 'Beilagen', 'granola|muesli|knuspermusli', 'Kommt auf die Mischung an: Nüsse, Schokolade und Trockenobst sind die Auslöser.'],

  // ---------------------------------------------------------------- Gemüse
  ['Gurke', 0, '', 0, 'Gemüse', 'gurken|cucumber'],
  ['Karotte', 0, '', 0, 'Gemüse', 'karotten|mohre|mohren|carrot'],
  ['Zucchini', 0, '', 0, 'Gemüse', ''],
  ['Kürbis', 0, '', 0, 'Gemüse', 'hokkaido|pumpkin|kurbissuppe'],
  ['Paprika', 0, '', 0, 'Gemüse', 'paprikaschote|bell pepper|capsicum', 'Gemeint ist süße Paprika, scharfe Chili siehe Chili.'],
  ['Brokkoli', 0, '', 0, 'Gemüse', 'broccoli|kai lan|chinesischer brokkoli'],
  ['Blumenkohl', 0, '', 0, 'Gemüse', 'cauliflower'],
  ['Kohl', 0, '', 0, 'Gemüse', 'weisskohl|spitzkohl|cabbage|kraut', 'Individuell unterschiedlich, roh manchmal schlechter.'],
  ['Chinakohl', 0, '', 0, 'Gemüse', 'pak choi|bok choy|pak choy|choy sum'],
  ['Blattsalat', 0, '', 0, 'Gemüse', 'salat|kopfsalat|eisbergsalat|lettuce|romana'],
  ['Rucola', 1, 'L', 0, 'Gemüse', 'rauke|arugula'],
  ['Zwiebel', 0, '', 0, 'Gemüse', 'zwiebeln|schalotte|schalotten|onion|shallot|rote zwiebel', 'Roh individuell schlechter verträglich.'],
  ['Frühlingszwiebel', 0, '', 0, 'Gemüse', 'fruhlingszwiebeln|lauchzwiebel|spring onion|scallion'],
  ['Knoblauch', 1, '', 0, 'Gemüse', 'garlic|knobi', 'Wird sehr unterschiedlich vertragen, gekocht meist besser als roh.'],
  ['Ingwer', 0, '', 0, 'Gemüse', 'ginger'],
  ['Galgant', 0, '', 0, 'Gemüse', 'galangal|kha|laos'],
  ['Zitronengras', 0, '', 0, 'Gemüse', 'lemongrass|takrai|serai'],
  ['Kaffirlimettenblätter', 0, '', 0, 'Gemüse', 'kaffirblatter|limettenblatter|makrut|kaffir lime leaves'],
  ['Bohnensprossen', 1, '', 0, 'Gemüse', 'sojasprossen|mungbohnensprossen|sprossen|bean sprouts|tauge'],
  ['Grüne Bohnen', 1, '', 0, 'Gemüse', 'gruene bohnen|brechbohnen|schlangenbohnen|long beans|green beans|buschbohnen'],
  ['Erbsen', 1, '', 0, 'Gemüse', 'peas|zuckerschoten'],
  ['Wasserspinat', 1, '', 0, 'Gemüse', 'morning glory|pak bung|kangkung|water spinach', 'Nicht mit Spinat verwandt, aber kaum Daten. Vorsichtig testen.'],
  ['Bambussprossen', 1, '', 0, 'Gemüse', 'bambus|bamboo shoots|rebung', 'Wenige Daten, oft aus der Dose oder fermentiert.'],
  ['Spargel', 0, '', 0, 'Gemüse', 'asparagus'],
  ['Rote Bete', 0, '', 0, 'Gemüse', 'beetroot'],
  ['Radieschen', 0, '', 0, 'Gemüse', 'rettich|daikon|radish'],
  ['Lauch', 0, '', 0, 'Gemüse', 'porree|leek'],
  ['Sellerie', 0, '', 0, 'Gemüse', 'staudensellerie|celery'],
  ['Fenchel', 0, '', 0, 'Gemüse', ''],
  ['Tomate', 2, 'L', 1, 'Gemüse', 'tomaten|tomato|tomatoes|cherrytomaten|tomatensauce|tomatensosse', 'Wenig Histamin, setzt aber körpereigenes frei.', 'unter 10 mg/kg'],
  ['Tomatenmark', 2, 'HL', 2, 'Gemüse', 'passierte tomaten|tomatenpuree|dosentomaten'],
  ['Spinat', 3, 'HL', 2, 'Gemüse', 'blattspinat|spinach', '', 'ca. 30–60 mg/kg'],
  ['Aubergine', 2, 'H', 2, 'Gemüse', 'auberginen|eggplant|thai aubergine|melanzani', '', 'ca. 20–30 mg/kg'],
  ['Avocado', 3, 'HL', 2, 'Gemüse', 'avocados|guacamole', '', 'ca. 20 mg/kg'],
  ['Pilze', 1, 'A', 1, 'Gemüse', 'champignons|shiitake|austernpilze|mushrooms|enoki|pilz'],
  ['Chili', 1, 'L', 0, 'Gemüse', 'chilis|chilli|peperoni|prik|bird eye|chilischote|scharf|cabai', 'Schärfe kann die Beschwerden verstärken. „Mai phet“ = nicht scharf.'],
  ['Algen', 2, 'L', 1, 'Gemüse', 'nori|seetang|wakame|seaweed'],
  ['Oliven', 2, 'H', 2, 'Gemüse', 'olive|olives'],
  ['Sauerkraut', 3, 'H', 3, 'Gemüse', 'kimchi|fermentiertes gemuse', '', 'bis ca. 200 mg/kg'],
  ['Eingelegtes Gemüse', 3, 'H', 2, 'Gemüse', 'pickles|essiggurken|eingelegt|acar|pickled', 'Fermentiert oder in Essig: beides ungünstig.'],
  ['Hülsenfrüchte', 1, 'L', 1, 'Gemüse', 'linsen|kichererbsen|dal|dhal|hummus|lentils|chickpeas', 'In kleinen Mengen oft okay, größere Portionen eher nicht.'],
  ['Bohnen', 2, 'L', 1, 'Gemüse', 'kidneybohnen|weisse bohnen|schwarze bohnen|baked beans|beans'],
  ['Sojabohnen', 2, 'L', 1, 'Gemüse', 'soja|edamame|soybeans'],
  ['Tofu', 1, 'L', 1, 'Gemüse', 'tahu|seidentofu|tofu frittiert', 'Frischer Tofu geht oft, fermentierter nicht.'],
  ['Tempeh', 3, 'HA', 3, 'Gemüse', 'tempe', 'Fermentierte Sojabohnen.'],

  // ---------------------------------------------------------------- Obst
  ['Apfel', 0, '', 0, 'Obst', 'apfel|aepfel|apple|apfelmus|apfelsaft'],
  ['Birne', 0, '', 0, 'Obst', 'birnen|pear'],
  ['Melone', 0, '', 0, 'Obst', 'honigmelone|cantaloupe|melon'],
  ['Wassermelone', 0, '', 0, 'Obst', 'watermelon|tang mo'],
  ['Heidelbeeren', 0, '', 0, 'Obst', 'blaubeeren|blueberries'],
  ['Kirschen', 0, '', 0, 'Obst', 'kirsche|cherries'],
  ['Pfirsich', 0, '', 0, 'Obst', 'pfirsiche|nektarine|aprikose|aprikosen|peach'],
  ['Litschi', 0, '', 0, 'Obst', 'litschis|lychee|lychees|lici'],
  ['Kokosnuss', 0, '', 0, 'Obst', 'kokos|coconut|kokosraspeln|kokosfleisch|kelapa'],
  ['Kokoswasser', 0, '', 0, 'Obst', 'coconut water|trinkkokosnuss|young coconut'],
  ['Mango', 1, 'L', 0, 'Obst', 'mangos|mangoes|mangga', 'Wird oft gut vertragen, nicht zu reif essen.'],
  ['Drachenfrucht', 1, '', 0, 'Obst', 'pitaya|dragon fruit|buah naga', 'Kaum Daten, vorsichtig testen.'],
  ['Rambutan', 1, '', 0, 'Obst', 'ngo', 'Kaum Daten, vorsichtig testen.'],
  ['Longan', 1, '', 0, 'Obst', 'lam yai|drachenauge', 'Kaum Daten, vorsichtig testen.'],
  ['Mangostan', 1, '', 0, 'Obst', 'mangosteen|manggis', 'Kaum Daten, vorsichtig testen.'],
  ['Jackfrucht', 1, '', 0, 'Obst', 'jackfruit|nangka|khanun', 'Kaum Daten, vorsichtig testen.'],
  ['Durian', 2, 'A', 1, 'Obst', 'stinkfrucht|durien', 'Kaum Daten. Sehr reif und reich an Aminen, eher meiden.'],
  ['Schlangenfrucht', 1, '', 0, 'Obst', 'salak|snake fruit', 'Kaum Daten, vorsichtig testen.'],
  ['Maracuja', 1, 'L', 0, 'Obst', 'passionsfrucht|passion fruit|markisa'],
  ['Grüne Papaya', 1, '', 0, 'Obst', 'gruene papaya|unreife papaya|green papaya', 'Unreif, als Gemüse im Som Tam. Kaum Daten, reife Papaya ist ungünstiger.'],
  ['Papaya', 2, 'AL', 1, 'Obst', 'papayas|malakor|pepaya'],
  ['Ananas', 2, 'AL', 1, 'Obst', 'pineapple|nanas|sapparot'],
  ['Banane', 2, 'A', 1, 'Obst', 'bananen|banana|pisang|kluay', 'Je reifer, desto schlechter.'],
  ['Guave', 2, 'L', 1, 'Obst', 'guava|jambu'],
  ['Orange', 2, 'L', 0, 'Obst', 'orangen|mandarine|mandarinen|grapefruit|pomelo|zitrusfruchte|orangensaft|o saft|jeruk'],
  ['Zitrone', 1, 'L', 0, 'Obst', 'zitronen|zitronensaft|lemon'],
  ['Limette', 1, 'L', 0, 'Obst', 'limetten|limettensaft|lime|manao', 'Als Spritzer meist unproblematisch.'],
  ['Erdbeeren', 2, 'L', 1, 'Obst', 'erdbeere|strawberry|strawberries'],
  ['Himbeeren', 2, 'L', 1, 'Obst', 'himbeere|raspberries'],
  ['Kiwi', 2, 'L', 1, 'Obst', 'kiwis'],
  ['Weintrauben', 1, '', 0, 'Obst', 'trauben|grapes'],
  ['Pflaumen', 1, '', 0, 'Obst', 'zwetschgen|plums'],
  ['Trockenobst', 1, 'A', 1, 'Obst', 'rosinen|getrocknete mango|datteln|dried fruit', 'Oft geschwefelt, das verschlechtert die Verträglichkeit.'],
  ['Tamarinde', 1, '', 1, 'Obst', 'tamarind|makham|asam', 'Kaum Daten, meist nur als Würze.'],

  // ---------------------------------------------------------------- Fleisch
  ['Hähnchen', 0, '', 0, 'Fleisch', 'hahnchen|huhn|hendl|chicken|gai|kai|ayam|hahnchenbrust|pute|truthahn', 'Frisch zubereitet. Fleisch, das in der Hitze lange herumlag, ist ungünstiger.', 'frisch unter 1 mg/kg'],
  ['Rindfleisch', 0, '', 0, 'Fleisch', 'rind|beef|nuea|sapi|steak|rinderhack'],
  ['Schweinefleisch', 0, '', 0, 'Fleisch', 'schwein|pork|moo|babi|schweinebauch'],
  ['Ente', 0, '', 0, 'Fleisch', 'duck|bebek|ped'],
  ['Lamm', 0, '', 0, 'Fleisch', 'lammfleisch|lamb'],
  ['Hackfleisch', 1, '', 1, 'Fleisch', 'hack|minced|mince|gehacktes|frikadelle|bulette|faschiertes', 'Verdirbt schnell, nur ganz frisch.'],
  ['Gekochter Schinken', 1, 'H', 1, 'Fleisch', 'kochschinken|schinken|ham'],
  ['Speck', 2, 'H', 2, 'Fleisch', 'bacon|bauchspeck'],
  ['Würstchen', 2, 'H', 2, 'Fleisch', 'wurstchen|hot dog|bratwurst|wiener|sausage|nem|sai krok', 'Thai-Würste (Sai Krok, Nem) sind oft fermentiert und damit noch schlechter.'],
  ['Salami', 3, 'HA', 3, 'Fleisch', 'rohwurst|chorizo|pepperoni|mettwurst|aufschnitt|wurst', '', 'bis ca. 300 mg/kg'],
  ['Rohschinken', 3, 'H', 3, 'Fleisch', 'serrano|parmaschinken|prosciutto|lachsschinken'],
  ['Innereien', 2, 'H', 2, 'Fleisch', 'leber|niere|liver'],

  // ---------------------------------------------------------------- Fisch & Meeresfrüchte
  ['Fisch, frisch', 1, 'H', 1, 'Fisch', 'fisch|fish|pla|ikan|weissfisch|barsch|wolfsbarsch|snapper|red snapper|tilapia|seabass|mahi mahi', 'Nur wirklich fangfrisch. Ohne Kühlung bildet sich in Fisch schnell Histamin.', 'frisch unter 10 mg/kg'],
  ['Fisch, tiefgekühlt', 0, '', 0, 'Fisch', 'tk fisch|tiefkuhlfisch|frozen fish'],
  ['Lachs', 1, 'H', 1, 'Fisch', 'salmon|lachsfilet'],
  ['Thunfisch', 3, 'H', 3, 'Fisch', 'tuna|thunfischdose|thunfisch dose|tongkol|cakalang', 'Gehört zu den Fischen, in denen sich besonders schnell Histamin bildet.', 'frisch gering, Dose teils über 100 mg/kg'],
  ['Makrele', 3, 'H', 3, 'Fisch', 'makrelen|mackerel|pla thu'],
  ['Sardinen', 3, 'H', 3, 'Fisch', 'sardine|sardellen|anchovis|anchovies|ikan bilis|teri'],
  ['Hering', 3, 'H', 3, 'Fisch', 'matjes|bismarckhering'],
  ['Räucherfisch', 3, 'H', 3, 'Fisch', 'rauchfisch|raucherlachs|geraucherter fisch|smoked salmon|smoked fish'],
  ['Getrockneter Fisch', 3, 'H', 3, 'Fisch', 'trockenfisch|dried fish|ikan asin|salzfisch'],
  ['Garnelen', 2, 'HL', 1, 'Fisch', 'garnele|shrimps|shrimp|prawns|prawn|gung|goong|kung|udang|scampi|krabben', 'Meeresfrüchte sind auch frisch oft problematisch.'],
  ['Getrocknete Garnelen', 3, 'H', 3, 'Fisch', 'getrocknete garnele|dried shrimp|gung haeng|ebi'],
  ['Tintenfisch', 2, 'HL', 1, 'Fisch', 'calamari|squid|pla muek|sotong|cumi|oktopus'],
  ['Muscheln', 2, 'HL', 2, 'Fisch', 'miesmuscheln|venusmuscheln|clams|mussels|austern|oysters|jakobsmuscheln|scallops|hoi'],
  ['Krebs', 2, 'HL', 1, 'Fisch', 'krabbe|crab|poo|kepiting|hummer|lobster|languste'],
  ['Fischbällchen', 2, 'H', 2, 'Fisch', 'fishballs|fish balls|luk chin|bakso ikan|surimi|fischfrikadelle'],

  // ---------------------------------------------------------------- Eier & Milch
  ['Ei', 1, 'L', 0, 'Eier & Milch', 'eier|egg|eggs|spiegelei|ruhrei|omelett|omelette|telur|khai|kai dao|gekochtes ei', 'Durchgegart meist okay. Rohes Eiweiß setzt Histamin frei.'],
  ['Milch', 0, '', 0, 'Eier & Milch', 'vollmilch|milk|frischmilch'],
  ['Kondensmilch', 0, '', 0, 'Eier & Milch', 'gezuckerte kondensmilch|condensed milk|susu kental'],
  ['Butter', 0, '', 0, 'Eier & Milch', ''],
  ['Sahne', 0, '', 0, 'Eier & Milch', 'schlagsahne|cream|rahm'],
  ['Frischkäse', 0, '', 0, 'Eier & Milch', 'frischkase|cream cheese|philadelphia|ricotta|mascarpone'],
  ['Quark', 0, '', 0, 'Eier & Milch', 'topfen|hüttenkäse|huttenkase|cottage cheese'],
  ['Mozzarella', 1, '', 1, 'Eier & Milch', 'burrata', 'Junger Käse, meist besser als gereifter.'],
  ['Joghurt', 1, 'H', 1, 'Eier & Milch', 'jogurt|yoghurt|yogurt|lassi|skyr'],
  ['Kefir', 1, 'H', 1, 'Eier & Milch', 'buttermilch|dickmilch'],
  ['Saure Sahne', 1, 'H', 1, 'Eier & Milch', 'sauerrahm|schmand|creme fraiche|sour cream'],
  ['Gereifter Käse', 3, 'HA', 3, 'Eier & Milch', 'kase|kaese|cheese|hartkase|gouda|emmentaler|cheddar|parmesan|bergkase|camembert|brie|blauschimmel|feta|halloumi|reibekase', '', 'stark schwankend, 10 bis über 1000 mg/kg'],
  ['Schmelzkäse', 2, 'H', 2, 'Eier & Milch', 'scheibletten|kasesauce|cheese sauce|toastkase'],
  ['Hafermilch', 0, '', 0, 'Eier & Milch', 'haferdrink|oat milk|reismilch|reisdrink'],
  ['Sojamilch', 1, 'L', 1, 'Eier & Milch', 'sojadrink|soy milk'],
  ['Mandelmilch', 1, '', 0, 'Eier & Milch', 'mandeldrink|almond milk'],
  ['Speiseeis', 1, '', 0, 'Eier & Milch', 'eis|eiscreme|ice cream|gelato|softeis', 'Je nach Sorte: Schoko, Nuss und Erdbeere sind ungünstig.'],

  // ---------------------------------------------------------------- Nüsse & Samen
  ['Erdnüsse', 2, 'L', 1, 'Nüsse', 'erdnuss|erdnusse|peanut|peanuts|kacang|erdnussbutter'],
  ['Erdnusssoße', 2, 'L', 1, 'Nüsse', 'erdnusssauce|erdnusssosse|peanut sauce|satay sauce|bumbu kacang'],
  ['Cashewnüsse', 2, 'A', 1, 'Nüsse', 'cashew|cashews|cashewnusse|mete'],
  ['Walnüsse', 2, 'AL', 1, 'Nüsse', 'walnuss|walnusse|walnut'],
  ['Haselnüsse', 1, '', 0, 'Nüsse', 'haselnuss|haselnusse|hazelnut|nutella'],
  ['Mandeln', 1, '', 0, 'Nüsse', 'mandel|almond|almonds'],
  ['Macadamia', 1, '', 0, 'Nüsse', 'macadamianusse'],
  ['Sesam', 1, '', 0, 'Nüsse', 'sesamol|tahin|tahini|sesame'],
  ['Kürbiskerne', 0, '', 0, 'Nüsse', 'kurbiskerne|pumpkin seeds'],
  ['Chiasamen', 0, '', 0, 'Nüsse', 'chia|leinsamen'],

  // ---------------------------------------------------------------- Saucen & Gewürze
  ['Fischsauce', 3, 'H', 3, 'Saucen', 'fischsosse|fish sauce|nam pla|nampla|nuoc mam', 'Fast jedes Thai-Gericht ist damit gewürzt. Kann man oft abbestellen: „mai sai nam pla“.', 'ca. 100–1000 mg/kg'],
  ['Garnelenpaste', 3, 'H', 3, 'Saucen', 'shrimp paste|kapi|terasi|belacan|krabbenpaste', 'Steckt in vielen Currypasten und Sambals.', 'oft mehrere 100 mg/kg'],
  ['Austernsauce', 3, 'H', 3, 'Saucen', 'austernsosse|oyster sauce|nam man hoi'],
  ['Sojasauce', 3, 'HA', 3, 'Saucen', 'sojasosse|soy sauce|shoyu|kecap asin|see ew|seasoning sauce|maggi|golden mountain', '', 'stark schwankend, teils über 500 mg/kg'],
  ['Kecap Manis', 3, 'HA', 3, 'Saucen', 'ketjap manis|susse sojasauce|sweet soy sauce|kecap'],
  ['Hoisinsauce', 3, 'HA', 3, 'Saucen', 'hoisin|bohnenpaste|sojabohnenpaste|tao jiao|miso|doenjang|gochujang'],
  ['Currypaste', 3, 'H', 3, 'Saucen', 'thai currypaste|rote currypaste|grune currypaste|curry paste|prik gaeng|bumbu|base genep', 'Thai- und Bali-Pasten enthalten fast immer Garnelenpaste.'],
  ['Currypulver', 1, 'L', 0, 'Saucen', 'curry pulver|curry powder|garam masala'],
  ['Sambal', 2, 'L', 1, 'Saucen', 'sambal oelek|sambal matah|chilisauce|sriracha|nam prik|chilipaste', 'Sambal Terasi oder Nam Prik Kapi enthalten Garnelenpaste und sind deutlich schlechter.'],
  ['Sweet-Chili-Sauce', 1, '', 0, 'Saucen', 'sweet chili|susse chilisauce|nam jim gai'],
  ['Essig', 2, 'H', 1, 'Saucen', 'weinessig|balsamico|apfelessig|vinegar', 'Heller Branntweinessig wird besser vertragen als Wein- oder Balsamessig.'],
  ['Ketchup', 2, 'HL', 2, 'Saucen', 'tomatenketchup|catsup', '', 'ca. 20 mg/kg'],
  ['Mayonnaise', 1, '', 0, 'Saucen', 'mayo|aioli|remoulade'],
  ['Senf', 1, '', 0, 'Saucen', 'mustard'],
  ['Glutamat', 2, 'L', 0, 'Saucen', 'mononatriumglutamat|msg|ajinomoto|geschmacksverstarker|hefeextrakt', 'Wird in Garküchen oft großzügig verwendet. „Mai sai pong churot“ = ohne Glutamat.'],
  ['Brühe', 1, '', 1, 'Saucen', 'bruhe|fond|stock|bruhwurfel|suppe|bouillon', 'Frisch gekocht gut, lange gezogene oder Fertigbrühe schlechter.'],
  ['Kokosmilch', 0, '', 0, 'Saucen', 'kokosnussmilch|coconut milk|kokoscreme|santan|kati'],
  ['Palmzucker', 0, '', 0, 'Saucen', 'kokosbluetenzucker|palm sugar|gula merah|gula jawa'],
  ['Zucker', 0, '', 0, 'Saucen', 'sugar|sirup'],
  ['Honig', 0, '', 0, 'Saucen', 'honey'],
  ['Salz', 0, '', 0, 'Saucen', 'salt'],
  ['Pfeffer', 1, '', 0, 'Saucen', 'schwarzer pfeffer|pepper'],
  ['Kurkuma', 0, '', 0, 'Saucen', 'turmeric|kunyit|gelbwurz'],
  ['Kräuter', 0, '', 0, 'Saucen', 'krauter|koriander|thai basilikum|basilikum|minze|petersilie|dill|schnittlauch|coriander|cilantro|basil|mint|krapao|horapa'],
  ['Gewürze', 0, '', 0, 'Saucen', 'kreuzkummel|kardamom|nelken|sternanis|zimt|cumin|koriandersamen'],
  ['Pflanzenöl', 0, '', 0, 'Saucen', 'ol|oel|bratol|sonnenblumenol|rapsol|olivenol|kokosol|oil'],
  ['Frittiertes', 1, '', 0, 'Saucen', 'frittiert|fried|goreng|tod|ausgebacken', 'Altes Frittierfett in Garküchen kann zusätzlich belasten.'],

  // ---------------------------------------------------------------- Getränke
  ['Wasser', 0, '', 0, 'Getränke', 'water|mineralwasser|sprudel'],
  ['Kräutertee', 0, '', 0, 'Getränke', 'krautertee|ingwertee|pfefferminztee|kamillentee|zitronengrastee|herbal tea'],
  ['Kaffee', 1, '', 0, 'Getränke', 'espresso|cappuccino|latte|coffee|kopi|eiskaffee', 'Wird sehr unterschiedlich vertragen.'],
  ['Schwarzer Tee', 2, 'B', 0, 'Getränke', 'schwarztee|gruner tee|grüntee|green tea|black tea|matcha|eistee|teh'],
  ['Thai Tea', 2, 'B', 0, 'Getränke', 'thai iced tea|cha yen|cha thai|thai milk tea'],
  ['Bubble Tea', 2, 'B', 0, 'Getränke', 'boba|milk tea'],
  ['Bier', 2, 'HB', 1, 'Getränke', 'beer|chang|singha|leo|bintang|pils|weizenbier', 'Wenig Histamin, aber Alkohol hemmt den Abbau.', 'unter 1 mg/l'],
  ['Rotwein', 3, 'HB', 2, 'Getränke', 'red wine|rotweine', '', 'ca. 1–10 mg/l'],
  ['Weißwein', 2, 'HB', 1, 'Getränke', 'weisswein|white wine|rose|rosewein|wein|wine'],
  ['Sekt', 2, 'HB', 1, 'Getränke', 'prosecco|champagner|sparkling'],
  ['Spirituosen', 2, 'B', 0, 'Getränke', 'schnaps|vodka|wodka|gin|rum|whisky|arak|sangsom|tequila|alkohol'],
  ['Cocktail', 2, 'B', 0, 'Getränke', 'cocktails|mojito|pina colada|bucket|longdrink'],
  ['Energydrink', 2, 'B', 0, 'Getränke', 'energy drink|red bull|krating daeng|m 150|m150'],
  ['Cola', 1, '', 0, 'Getränke', 'coke|softdrink|limonade|limo|fanta|sprite|soda'],
  ['Kakao', 2, 'AL', 1, 'Getränke', 'kakaogetrank|heisse schokolade|milo|ovomaltine|hot chocolate'],
  ['Fruchtsaft', 1, 'L', 0, 'Getränke', 'saft|juice|smoothie|shake|fruit shake', 'Kommt aufs Obst an: Melone, Wassermelone, Kokos sind gut, Ananas, Banane, Orange, Papaya eher nicht.'],

  // ---------------------------------------------------------------- Süßes & Snacks
  ['Schokolade', 2, 'AL', 1, 'Süßes', 'schoko|chocolate|nutella|brownie|schokokuchen'],
  ['Kuchen', 1, '', 0, 'Süßes', 'gebäck|geback|kekse|cookies|croissant|muffin|waffel|pfannkuchen|pancake|crepe', 'Hängt an Füllung und Belag.'],
  ['Gummibärchen', 1, '', 0, 'Süßes', 'gummibarchen|fruchtgummi|bonbons|candy|sussigkeiten'],
  ['Chips', 1, '', 0, 'Süßes', 'kartoffelchips|crisps|lays'],
  ['Krupuk', 2, 'H', 1, 'Süßes', 'krabbenchips|prawn crackers|kerupuk|krupuk udang|garnelenchips', 'Meist aus Garnelen oder Fisch.'],
  ['Hefe', 1, '', 0, 'Süßes', 'backhefe'],
];

export const FOODS = RAW.map(([name, s, flags, h, cat, aliases, note, range], i) => ({
  id: `f${i}`, name, s, flags, h, cat,
  aliases: aliases ? aliases.split('|') : [],
  note: note || '', range: range || '',
}));

export const CATEGORIES = [...new Set(FOODS.map((f) => f.cat))];

const byName = Object.fromEntries(FOODS.map((f) => [f.name, f]));

// ---------------------------------------------------------------- Gerichte
// z: Zutaten (Namen aus FOODS), tip: Bestell-Tipp
const DISHES_RAW = [
  // Thailand
  ['Pad Thai', 'Thailand', 'phat thai|pad thai gung|pad thai gai',
    ['Reisnudeln', 'Ei', 'Tofu', 'Bohnensprossen', 'Frühlingszwiebel', 'Erdnüsse', 'Fischsauce', 'Tamarinde', 'Palmzucker', 'Limette', 'Getrocknete Garnelen'],
    'Ohne Garnelen, ohne Fischsauce und ohne getrocknete Garnelen bestellen. Erdnüsse separat.'],
  ['Tom Yum', 'Thailand', 'tom yam|tom yum gung|tom yum goong|tom yum kung',
    ['Garnelen', 'Zitronengras', 'Galgant', 'Kaffirlimettenblätter', 'Chili', 'Limette', 'Fischsauce', 'Pilze', 'Tomate', 'Currypaste'],
    'Mit Hähnchen statt Garnelen ist es etwas besser, Fischsauce und Chilipaste bleiben.'],
  ['Tom Kha Gai', 'Thailand', 'tom kha|tom kha kai|kokossuppe',
    ['Hähnchen', 'Kokosmilch', 'Galgant', 'Zitronengras', 'Kaffirlimettenblätter', 'Pilze', 'Fischsauce', 'Limette', 'Chili'],
    'Eine der besseren Suppen. Nach wenig Fischsauce fragen.'],
  ['Grünes Curry', 'Thailand', 'gruenes curry|green curry|gaeng keow wan|kaeng khiao wan',
    ['Currypaste', 'Kokosmilch', 'Hähnchen', 'Aubergine', 'Kräuter', 'Fischsauce', 'Palmzucker', 'Reis'],
    'Die Paste enthält fast immer Garnelenpaste.'],
  ['Rotes Curry', 'Thailand', 'red curry|gaeng daeng|kaeng phet|panang|phanaeng|panaeng',
    ['Currypaste', 'Kokosmilch', 'Hähnchen', 'Bambussprossen', 'Kaffirlimettenblätter', 'Fischsauce', 'Palmzucker', 'Reis']],
  ['Massaman Curry', 'Thailand', 'massaman|matsaman',
    ['Currypaste', 'Kokosmilch', 'Rindfleisch', 'Kartoffeln', 'Erdnüsse', 'Zwiebel', 'Tamarinde', 'Fischsauce', 'Gewürze', 'Reis']],
  ['Som Tam', 'Thailand', 'papayasalat|papaya salat|som tum|papaya salad',
    ['Grüne Papaya', 'Tomate', 'Grüne Bohnen', 'Erdnüsse', 'Chili', 'Knoblauch', 'Fischsauce', 'Limette', 'Getrocknete Garnelen', 'Palmzucker'],
    'Som Tam Thai ist die mildeste Variante, Som Tam Pla Ra (fermentierter Fisch) unbedingt meiden.'],
  ['Khao Pad', 'Thailand', 'gebratener reis|fried rice|khao phat|khao pad gai',
    ['Reis', 'Ei', 'Zwiebel', 'Hähnchen', 'Sojasauce', 'Fischsauce', 'Gurke', 'Limette'],
    'Wird meist mit Reis vom Vortag gemacht.', true],
  ['Pad Krapao', 'Thailand', 'pad kra pao|phat kaphrao|krapao|basilikum hackfleisch|holy basil',
    ['Hackfleisch', 'Kräuter', 'Chili', 'Knoblauch', 'Austernsauce', 'Fischsauce', 'Sojasauce', 'Ei', 'Reis']],
  ['Pad See Ew', 'Thailand', 'phat si io|pad see eiw|pad siew',
    ['Reisnudeln', 'Sojasauce', 'Ei', 'Brokkoli', 'Hähnchen', 'Austernsauce', 'Zucker']],
  ['Pad Pak Ruam', 'Thailand', 'gebratenes gemuse|stir fried vegetables|pad pak|morning glory gebraten|pad pak bung',
    ['Brokkoli', 'Karotte', 'Kohl', 'Pilze', 'Knoblauch', 'Austernsauce', 'Sojasauce', 'Reis'],
    'Ohne Austernsauce bestellen, mit Salz und Knoblauch geht es gut.'],
  ['Khao Man Gai', 'Thailand', 'khao man kai|hainan chicken|hainanese chicken rice|chicken rice',
    ['Hähnchen', 'Reis', 'Ingwer', 'Knoblauch', 'Gurke', 'Brühe', 'Hoisinsauce'],
    'Eins der verträglichsten Gerichte, wenn die Soße weggelassen wird.'],
  ['Larb', 'Thailand', 'laab|larb gai|larb moo',
    ['Hackfleisch', 'Limette', 'Fischsauce', 'Chili', 'Kräuter', 'Zwiebel', 'Reis']],
  ['Gai Yang', 'Thailand', 'kai yang|grillhahnchen|gegrilltes hahnchen|grilled chicken',
    ['Hähnchen', 'Knoblauch', 'Kräuter', 'Fischsauce', 'Sojasauce', 'Klebreis'],
    'Am besten direkt vom Grill, nicht das, was schon lange liegt.'],
  ['Moo Ping', 'Thailand', 'mu ping|schweinespiesse|pork skewers',
    ['Schweinefleisch', 'Knoblauch', 'Sojasauce', 'Austernsauce', 'Kokosmilch', 'Palmzucker', 'Klebreis']],
  ['Satay', 'Thailand & Bali', 'sate|sate ayam|satay gai|satespiesse',
    ['Hähnchen', 'Kurkuma', 'Kokosmilch', 'Erdnusssoße', 'Gurke', 'Essig', 'Sojasauce']],
  ['Mango Sticky Rice', 'Thailand', 'khao niao mamuang|mango klebreis|mango mit klebreis',
    ['Klebreis', 'Mango', 'Kokosmilch', 'Zucker', 'Sesam'],
    'Gute Wahl für den Nachtisch.'],
  ['Roti mit Banane', 'Thailand', 'banana roti|banana pancake|roti kluay',
    ['Roti', 'Banane', 'Kondensmilch', 'Ei', 'Pflanzenöl'],
    'Mit Ei und Kondensmilch statt Banane und Nutella ist es besser.'],
  ['Frühlingsrollen', 'Thailand', 'fruhlingsrollen|spring rolls|po pia|popiah|lumpia',
    ['Glasnudeln', 'Kohl', 'Karotte', 'Schweinefleisch', 'Sojasauce', 'Frittiertes', 'Sweet-Chili-Sauce']],
  ['Khao Soi', 'Thailand', 'khao soy|khao soi gai',
    ['Eiernudeln', 'Currypaste', 'Kokosmilch', 'Hähnchen', 'Eingelegtes Gemüse', 'Zwiebel', 'Limette', 'Fischsauce']],
  ['Nudelsuppe', 'Thailand', 'kuay teow|kuay tiew|noodle soup|kway teow nam|boat noodles',
    ['Reisnudeln', 'Brühe', 'Hähnchen', 'Fischbällchen', 'Bohnensprossen', 'Kräuter', 'Fischsauce'],
    'Klare Brühe mit Hähnchen ohne Fischbällchen ist die beste Variante. Boat Noodles enthalten oft Blut und Sojasauce.'],
  ['Jok', 'Thailand', 'reissuppe|congee|joke|bubur|reisbrei|khao tom',
    ['Reis', 'Brühe', 'Schweinefleisch', 'Ingwer', 'Frühlingszwiebel', 'Ei'],
    'Gutes, mildes Frühstück. Sojasauce und Pickles dazu weglassen.'],

  // Bali / Indonesien
  ['Nasi Goreng', 'Bali', 'nasi goreng ayam|indonesischer bratreis',
    ['Reis', 'Kecap Manis', 'Sambal', 'Ei', 'Hähnchen', 'Zwiebel', 'Knoblauch', 'Garnelenpaste', 'Krupuk', 'Gurke'],
    'Wird meist mit Reis vom Vortag und Terasi gemacht.', true],
  ['Mie Goreng', 'Bali', 'bami goreng|gebratene nudeln|fried noodles',
    ['Eiernudeln', 'Kecap Manis', 'Kohl', 'Ei', 'Hähnchen', 'Knoblauch', 'Zwiebel', 'Sambal']],
  ['Nasi Campur', 'Bali', 'nasi campur bali|nasi ayam|nasi padang|reis mit beilagen',
    ['Reis', 'Hähnchen', 'Tempeh', 'Ei', 'Sambal', 'Erdnüsse', 'Grüne Bohnen', 'Currypaste', 'Krupuk'],
    'Selbst zusammenstellen: Reis, Hähnchen, Gemüse. Tempeh, Sambal und Erdnüsse weglassen.'],
  ['Gado-Gado', 'Bali', 'gado gado|lotek|pecel',
    ['Kartoffeln', 'Tofu', 'Tempeh', 'Ei', 'Bohnensprossen', 'Grüne Bohnen', 'Kohl', 'Erdnusssoße', 'Krupuk']],
  ['Babi Guling', 'Bali', 'spanferkel|suckling pig',
    ['Schweinefleisch', 'Currypaste', 'Kurkuma', 'Ingwer', 'Chili', 'Reis', 'Sambal']],
  ['Ayam Betutu', 'Bali', 'betutu',
    ['Hähnchen', 'Currypaste', 'Kurkuma', 'Ingwer', 'Galgant', 'Chili', 'Knoblauch', 'Reis']],
  ['Sate Lilit', 'Bali', 'sate lilit ikan',
    ['Fisch, frisch', 'Kokosnuss', 'Currypaste', 'Zitronengras', 'Chili'],
    'Oft aus Makrele oder Thunfisch gemacht.'],
  ['Soto Ayam', 'Bali', 'soto|hahnchensuppe|indonesische hahnchensuppe',
    ['Hähnchen', 'Brühe', 'Kurkuma', 'Glasnudeln', 'Ei', 'Bohnensprossen', 'Limette', 'Sambal']],
  ['Pisang Goreng', 'Bali', 'gebackene banane|fried banana|banana fritters',
    ['Banane', 'Frittiertes', 'Zucker']],
  ['Smoothie Bowl', 'Bali', 'acai bowl|smoothiebowl',
    ['Banane', 'Drachenfrucht', 'Mango', 'Müsli', 'Kokosnuss', 'Kokoswasser'],
    'Ohne Banane, mit Drachenfrucht, Mango und Kokos mischen lassen.'],

  // Allgemein
  ['Pizza Margherita', 'Allgemein', 'pizza',
    ['Brot (Hefe)', 'Tomatenmark', 'Mozzarella', 'Kräuter', 'Pflanzenöl']],
  ['Spaghetti Bolognese', 'Allgemein', 'bolognese|spaghetti bolo',
    ['Nudeln', 'Hackfleisch', 'Tomatenmark', 'Zwiebel', 'Gereifter Käse']],
  ['Burger', 'Allgemein', 'hamburger|cheeseburger',
    ['Brot (Hefe)', 'Rindfleisch', 'Gereifter Käse', 'Ketchup', 'Tomate', 'Blattsalat', 'Zwiebel']],
  ['Avocado-Toast', 'Allgemein', 'avocado toast|avo toast',
    ['Brot (Hefe)', 'Avocado', 'Ei', 'Zitrone', 'Salz']],
  ['Rührei mit Toast', 'Allgemein', 'scrambled eggs|eggs and toast|fruhstuck',
    ['Ei', 'Brot (Hefe)', 'Butter', 'Salz']],
  ['Porridge', 'Allgemein', 'haferbrei|oatmeal bowl',
    ['Haferflocken', 'Milch', 'Apfel', 'Zucker']],
  ['Pommes', 'Allgemein', 'fries|french fries|pommes frites',
    ['Kartoffeln', 'Frittiertes', 'Salz']],
  ['Club Sandwich', 'Allgemein', 'clubsandwich',
    ['Brot (Hefe)', 'Hähnchen', 'Speck', 'Ei', 'Tomate', 'Blattsalat', 'Mayonnaise']],
];

export const DISHES = DISHES_RAW.map(([name, region, aliases, z, tip, leftover], i) => ({
  id: `d${i}`, name, region,
  aliases: aliases ? aliases.split('|') : [],
  foods: z.map((n) => byName[n]).filter(Boolean),
  tip: tip || '', leftover: !!leftover,
}));

// ---------------------------------------------------------------- Suche

/** Kleinschreibung, ohne Akzente, ä/ae gleich behandelt */
export function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const termsOf = (x) => [x.name, ...x.aliases].map(norm).filter(Boolean);
const INDEX = [
  ...DISHES.map((d) => ({ kind: 'dish', item: d, terms: termsOf(d) })),
  ...FOODS.map((f) => ({ kind: 'food', item: f, terms: termsOf(f) })),
];
// Alle Suchbegriffe, längste zuerst (damit "getrocknete garnelen" vor "garnelen" greift)
const TERMS = INDEX.flatMap((e) => e.terms.map((t) => ({ t, e }))).sort((a, b) => b.t.length - a.t.length);

/** Vorschläge beim Tippen */
export function suggest(query, limit = 8) {
  const q = norm(query);
  if (!q) return [];
  const scored = [];
  for (const e of INDEX) {
    let best = 0;
    e.terms.forEach((t, i) => {
      if (t === q) best = Math.max(best, 100);
      else if (i === 0 && t.startsWith(q)) best = Math.max(best, 90 - t.length / 10);
      else if (t.startsWith(q)) best = Math.max(best, 80 - t.length / 10);
      else if (t.split(' ').some((w) => w.startsWith(q))) best = Math.max(best, 60 - t.length / 10);
      else if (q.length >= 3 && t.includes(q)) best = Math.max(best, 40);
    });
    if (best) scored.push({ ...e, rank: best + (e.kind === 'dish' ? 1 : 0) });
  }
  return scored.sort((a, b) => b.rank - a.rank).slice(0, limit);
}

// Vor der Suche raus, sonst wird aus "eine" ein Ei
const ARTICLES = new Set(['ein', 'eine', 'einer', 'einem', 'einen', 'eines']);
const SAUCE_WORDS = /(^|[^a-z])(sosse|sossen|sose|sauce|saucen|sauc|dip|dressing)([^a-z]|$)/;
const BASICS = new Set(['Kokosmilch', 'Palmzucker', 'Zucker', 'Honig', 'Salz', 'Kräuter', 'Gewürze', 'Pflanzenöl', 'Frittiertes', 'Brühe', 'Kurkuma']);

const STOP = new Set(('mit und oder dazu etwas viel wenig bisschen extra plus frisch frische frischer frisches gebraten gebratene gebratener '
  + 'gekocht gekochte gedunstet gegrillt gegrillte gebacken roh rohe klein kleine grosse grosser portion portionen stuck scheibe scheiben '
  + 'in im vom von der die das den dem ein eine einer einem auf als aus zum zur fur mal glas tasse schussel teller becher '
  + 'thai bali style art a la with and the of').split(' '));

/**
 * Analysiert Freitext wie "Pad Thai ohne Fischsauce" oder "Reis, Hähnchen, Gurke".
 * Liefert erkannte Gerichte, Lebensmittel (mit Herkunft) und nicht erkannte Wörter.
 */
export function analyze(text) {
  let s = ` ${norm(text)} `;
  // "ohne X und Y" merken und aus dem Text nehmen
  const excluded = new Set();
  s = s.replace(/\bohne ([^,;.+]+?)(?=\bmit\b|[,;.+]|$)/g, (_, rest) => {
    for (const { t, e } of TERMS) {
      if (e.kind !== 'food') continue;
      if (new RegExp(`(^|[^a-z])${escapeRe(t)}([a-z]{0,2})(?=[^a-z]|$)`).test(rest)) excluded.add(e.item.name);
    }
    // "ohne Soße": alle würzigen Saucen weg
    if (SAUCE_WORDS.test(rest)) FOODS.forEach((f) => { if (f.cat === 'Saucen' && f.s >= 1 && !BASICS.has(f.name)) excluded.add(f.name); });
    return ' , ';
  });
  s = s.replace(/[,;.+&()]|\bund\b|\bmit\b|\bdazu\b/g, ' , ')
    .replace(/[a-z]+/g, (w) => (ARTICLES.has(w) ? ' ' : w));

  const dishes = [];
  const direct = [];
  for (const { t, e } of TERMS) {
    const re = new RegExp(`(^|[^a-z])(${escapeRe(t)})([a-z]{0,2})(?=[^a-z]|$)`, 'g');
    let hit = false;
    s = s.replace(re, (m, pre) => { hit = true; return `${pre}${' '.repeat(m.length - pre.length)}`; });
    if (!hit) continue;
    if (e.kind === 'dish') { if (!dishes.includes(e.item)) dishes.push(e.item); }
    else if (!direct.includes(e.item)) direct.push(e.item);
  }

  const items = [];
  const add = (food, via) => {
    if (excluded.has(food.name)) return;
    const have = items.find((x) => x.food === food);
    if (have) { if (!via) have.via = ''; return; }
    items.push({ food, via });
  };
  direct.forEach((f) => add(f, ''));
  dishes.forEach((d) => d.foods.forEach((f) => add(f, d.name)));

  const unknown = s.split(',').map((w) => w.trim()).filter(Boolean)
    .map((w) => w.split(' ').filter((x) => x.length > 1 && !STOP.has(x) && !/^\d+$/.test(x)).join(' '))
    .filter(Boolean);

  return { dishes, items, unknown, excluded: [...excluded] };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Gesamtbewertung. Das schlechteste Lebensmittel bestimmt die Stufe,
 * mehrere kleine Auslöser zusammen heben sie an ("die Summe macht's").
 */
export function evaluate(text, { leftover = false } = {}) {
  const a = analyze(text);
  const foods = a.items.map((x) => x.food);
  if (!foods.length) return { ...a, score: null, content: null, reasons: [], triggers: [], leftover };
  let score = Math.max(...foods.map((f) => f.s));
  const content = Math.max(...foods.map((f) => f.h));
  const reasons = [];
  const mild = foods.filter((f) => f.s === 1).length;
  if (score < 2 && mild >= 3) { score = 2; reasons.push(`${mild} Zutaten mit „Vorsicht“ kommen zusammen.`); }
  const dishLeftover = a.dishes.some((d) => d.leftover);
  if (leftover) { score = Math.min(3, score + 1); reasons.push('Aufgewärmt oder vom Vortag: Histamin nimmt beim Stehen zu.'); }
  else if (dishLeftover) reasons.push('Wird oft mit Reis vom Vortag gemacht. Frisch gekocht ist besser.');
  const flags = new Set(foods.flatMap((f) => [...f.flags]));
  if (flags.has('B')) reasons.push('Enthält etwas, das den Histaminabbau hemmt (z. B. Alkohol oder Tee).');
  const triggers = [...foods].filter((f) => f.s >= 2).sort((x, y) => y.s - x.s || y.h - x.h);
  return { ...a, score, content, reasons, triggers, leftover };
}

export const level = (s) => LEVELS[s] || null;
