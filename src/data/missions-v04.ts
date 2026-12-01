// v0.4 : six missions de quatre rôles (structure A validée le 1er décembre 2026).
// Missions 1 et 2 : ouverture, jouées par tout le monde. Missions 3 à 6 : deux sont proposées
// selon les réponses aux missions d'ouverture (WP3).
// v0.4.1 (retour d'Ugo) : on se calque sur les versions longues de la v0.3.1. Une intro qui pose la
// situation, quatre rôles avec une courte description, un seul choix. Plus d'activité ni de question
// « pour de vrai » : le panneau se base sur les rôles choisis. Les activités restent ci-dessous, inutilisées.
// Les anciens rôles de la v0.3.1 restent dans missions.ts pour « Essayer d'autres rôles ».
import type { Choice, Mission } from '../types';

export type MissionKind = 'ouverture' | 'approfondissement';

export interface RoleV04 extends Choice {
  /** Bachelor visé par le rôle (identifiant du référentiel). */
  programmeId: string;
  /** Intérêts du référentiel mis en jeu par le rôle (poids 0..1). */
  interests: Record<string, number>;
}

export interface MissionV04 extends Omit<Mission, 'scene'> {
  kind: MissionKind;
  scene: Omit<Mission['scene'], 'choices'> & { choices: RoleV04[] };
}

const I = {
  contacts: 'in_avoir_des_contacts_avec_d_autres_personn',
  conseiller: 'in_conseiller',
  informer: 'in_informer_et_sensibiliser',
  construire: 'in_planifier_construire_dessin_technique',
  creer: 'in_dessiner_decorer_creer',
  organiser: 'in_planifier_organiser',
  chiffres: 'in_travailler_avec_des_chiffres',
  diriger: 'in_diriger_et_assumer_des_responsabilites',
  soigner: 'in_aider_et_soigner_les_autres',
  experimenter: 'in_experimenter_rechercher',
  technique: 'in_realiser_des_taches_techniques',
  mains: 'in_travailler_avec_ses_mains',
  machines: 'in_travailler_avec_des_machines',
  equipe: 'in_travailler_en_equipe',
  ordinateur: 'in_travailler_a_l_ordinateur',
  enfants: 'in_travailler_avec_des_enfants',
  electricite: 'in_travailler_avec_de_l_electricite_et_de_l',
  precision: 'in_travailler_avec_precision',
  deplacer: 'in_se_deplacer_souvent',
  physique: 'in_avoir_une_activite_physique',
  metal: 'in_travailler_le_metal',
  langues: 'in_utiliser_les_langues',
  exterieur: 'in_travailler_a_l_exterieur',
} as const;

type Opt = [string, string, string] | string[];

/** Fabrique un rôle à un seul geste. Le résultat « alt » s'affiche si l'option déclencheuse est choisie. */
function role(r: {
  id: string;
  programmeId: string;
  trackId: string;
  label: string;
  description: string;
  type: 'choisir' | 'ordonner';
  prompt: string;
  options: Opt;
  targetCount?: number;
  result: string;
  alt: string;
  altOption: number;
  interests: Record<string, number>;
}): RoleV04 {
  const options = r.options.map((label, i) => ({ id: `o${i + 1}`, label }));
  return {
    id: r.id,
    label: r.label,
    description: r.description,
    activityLabel: r.label,
    tags: [],
    trackId: r.trackId,
    programmeId: r.programmeId,
    interests: r.interests,
    microActivity: {
      type: r.type === 'ordonner' ? 'rank_priorities' : 'select_constraints',
      prompt: r.prompt,
      options,
      targetCount: r.type === 'ordonner' ? undefined : (r.targetCount ?? 1),
    },
    consequences: { default: r.result, alt: r.alt, altTriggerOptionId: `o${r.altOption}` },
  };
}

export const MISSIONS_V04: MissionV04[] = [
  {
    id: 'evenement',
    kind: 'ouverture',
    title: 'La fête du quartier',
    intro: 'Ton quartier organise une grande fête samedi : concerts, jeux et repas pour tous les âges. Tout reste à préparer et l’équipe d’organisation cherche du monde. Tu la rejoins.',
    illustrationId: 'evenement',
    tags: [],
    scene: {
      id: 'evenement-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'evt-lumiere', programmeId: 'ba_heia_ge', trackId: 'heia',
          label: 'Brancher la lumière et le son',
          description: 'Tirer les câbles, raccorder les projecteurs et les haut-parleurs, et vérifier que tout fonctionne sans danger.',
          type: 'choisir', prompt: 'Où places-tu les projecteurs ?',
          options: ['Devant la scène', 'Sur les côtés', 'En hauteur'],
          result: 'La scène s’allume. Tu ajoutes une lampe dans un coin sombre.',
          alt: 'Vu d’en haut, tout est éclairé. Personne n’est ébloui.', altOption: 3,
          interests: { [I.electricite]: 1, [I.technique]: 1, [I.diriger]: 0.5 },
        }),
        role({
          id: 'evt-scene', programmeId: 'ba_heia_archi', trackId: 'heia',
          label: 'Dessiner la scène et le décor',
          description: 'Imaginer la forme de la scène et la place du public, puis dessiner le plan pour que chacun voie bien.',
          type: 'choisir', prompt: 'Quelle forme donnes-tu à la scène ?',
          options: ['Ronde, au milieu', 'Carrée, contre un mur', 'En arc de cercle'],
          result: 'Tout le monde voit bien, même depuis le fond.',
          alt: 'Le public entoure la scène. La fête devient plus proche.', altOption: 1,
          interests: { [I.creer]: 1, [I.construire]: 1, [I.ordinateur]: 0.5 },
        }),
        role({
          id: 'evt-coord', programmeId: 'ba_heg_ee', trackId: 'heg',
          label: 'Organiser le programme et la buvette',
          description: 'Fixer les horaires, calculer ce qu’il faut acheter et faire en sorte que la buvette ne perde pas d’argent.',
          type: 'choisir', prompt: 'Qu’est-ce qui commence la fête ?',
          options: ['Le concert', 'Les jeux pour enfants', 'Le repas'],
          result: 'Pas d’attente à la buvette. Tout commence à l’heure.',
          alt: 'Les familles arrivent tôt. La buvette vend deux fois plus.', altOption: 2,
          interests: { [I.organiser]: 1, [I.diriger]: 1, [I.chiffres]: 0.5 },
        }),
        role({
          id: 'evt-liens', programmeId: 'ba_hets_ts', trackId: 'hets',
          label: 'Faire se rencontrer les générations',
          description: 'Imaginer des moments où enfants, familles et personnes âgées se parlent vraiment, au lieu de juste se croiser.',
          type: 'choisir', prompt: 'Qui places-tu à la même table ?',
          options: ['Une grand-mère et un enfant', 'Deux voisins fâchés', 'Une famille arrivée cette année'],
          result: 'Les gens discutent. Personne ne reste seul dans son coin.',
          alt: 'La grand-mère apprend un jeu de cartes à l’enfant.', altOption: 1,
          interests: { [I.contacts]: 1, [I.enfants]: 0.5, [I.informer]: 0.5, [I.equipe]: 0.5 },
        }),
      ],
    },
  },
  {
    id: 'lieu',
    kind: 'ouverture',
    title: 'Un lieu pour les jeunes',
    intro: 'Une vieille salle de ton quartier est vide depuis des années. Les jeunes veulent en faire un lieu où ils se sentent bien, et la commune est d’accord. Tu rejoins le projet.',
    illustrationId: 'lieu',
    tags: [],
    scene: {
      id: 'lieu-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'lieu-solide', programmeId: 'ba_heia_gc', trackId: 'heia',
          label: 'Rendre le bâtiment sûr et accessible',
          description: 'Vérifier que les murs et le plancher tiennent, et prévoir une rampe pour qu’une personne en fauteuil roulant entre seule.',
          type: 'choisir', prompt: 'Où construis-tu la rampe d’accès ?',
          options: ['Devant l’entrée', 'Sur le côté', 'Par la cour'],
          result: 'Une personne en fauteuil roulant entre seule. Le bâtiment est sûr.',
          alt: 'La rampe est plus longue, mais moins raide. C’est plus facile.', altOption: 2,
          interests: { [I.construire]: 1, [I.precision]: 1, [I.technique]: 0.5, [I.chiffres]: 0.5, [I.deplacer]: 0.5 },
        }),
        role({
          id: 'lieu-appli', programmeId: 'ba_heia_isc', trackId: 'heia',
          label: 'Créer l’appli pour réserver la salle',
          description: 'Programmer une application simple qui montre les heures libres et permet de réserver la salle en deux touches.',
          type: 'choisir', prompt: 'Quel bouton mets-tu en premier ?',
          options: ['Voir les heures libres', 'Réserver', 'Inviter des amis'],
          result: 'On réserve la salle en deux touches.',
          alt: 'L’appli fait venir du monde. Tu ajoutes un calendrier.', altOption: 3,
          interests: { [I.ordinateur]: 1, [I.organiser]: 0.5 },
        }),
        role({
          id: 'lieu-soins', programmeId: 'ba_heds_si', trackId: 'heds',
          label: 'Préparer le coin calme et les premiers soins',
          description: 'Installer un coin pour se reposer, préparer la trousse de secours et savoir comment réagir si quelqu’un se blesse.',
          type: 'choisir', targetCount: 3, prompt: 'Choisis trois choses pour la trousse.',
          options: ['Des pansements', 'Du désinfectant', 'Une poche de froid', 'Des gants', 'Une couverture'],
          result: 'Un jeune se coupe. Tu le soignes et tu préviens ses parents.',
          alt: 'Une jeune se tord la cheville. Le froid calme la douleur.', altOption: 3,
          interests: { [I.soigner]: 1, [I.contacts]: 1, [I.mains]: 0.5, [I.equipe]: 0.5 },
        }),
        role({
          id: 'lieu-jeunes', programmeId: 'ba_hets_ts', trackId: 'hets',
          label: 'Écouter les jeunes du quartier',
          description: 'Aller à la rencontre des jeunes avant de décider quoi que ce soit, pour savoir ce qui leur manque vraiment.',
          type: 'choisir', prompt: 'Quelle question poses-tu d’abord ?',
          options: ['Qu’est-ce qui te manque ici ?', 'Quand aimerais-tu venir ?', 'Avec qui viendrais-tu ?'],
          result: 'Les jeunes disent ce qui leur manque vraiment.',
          alt: 'Tu découvres qu’ils veulent un lieu ouvert le mercredi.', altOption: 2,
          interests: { [I.contacts]: 1, [I.conseiller]: 1, [I.informer]: 0.5, [I.equipe]: 0.5 },
        }),
      ],
    },
  },
  {
    id: 'ecole',
    kind: 'approfondissement',
    title: 'Un coin repas dans ton école',
    intro: 'Ton école veut ouvrir un coin repas pour midi. Aujourd’hui, beaucoup d’élèves mangent dehors ou dans les couloirs. Il faut un lieu agréable, bon marché et ouvert à tout le monde.',
    illustrationId: 'campus',
    tags: [],
    scene: {
      id: 'ecole-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'ecole-espace', programmeId: 'ba_heia_archi', trackId: 'heia',
          label: 'Aménager l’espace',
          description: 'Dessiner le plan de la salle : les tables, les passages, la lumière et un coin calme loin du bruit.',
          type: 'choisir', prompt: 'Où places-tu le coin calme ?',
          options: ['Près des fenêtres', 'Au fond, loin du bruit', 'Au milieu'],
          result: 'On circule bien, même quand tout le monde arrive.',
          alt: 'Le coin calme baigne dans la lumière. On aime s’y poser.', altOption: 1,
          interests: { [I.creer]: 1, [I.construire]: 1, [I.ordinateur]: 0.5 },
        }),
        role({
          id: 'campus-modele', programmeId: 'ba_heg_ee', trackId: 'heg',
          label: 'Faire tourner le service sans perdre d’argent',
          description: 'Calculer les prix, les achats et les recettes pour que le coin repas reste bon marché toute l’année.',
          type: 'choisir', prompt: 'À quel prix vends-tu un sandwich ?',
          options: ['3 francs', '5 francs', '7 francs'],
          result: 'Le service paie ses frais et reste bon marché.',
          alt: 'Tout le monde achète, mais l’argent manque en fin de mois.', altOption: 1,
          interests: { [I.chiffres]: 1, [I.organiser]: 1, [I.diriger]: 0.5 },
        }),
        // v0.4.2 : l'ostéopathie et le repérage des absents retirés du coin repas (retour d'Ugo).
        // Quels rôles conviennent à l'ostéopathie, et dans quelles missions : à décider avec les écoles.
        role({
          id: 'ecole-hygiene', programmeId: 'ba_heia_chimie', trackId: 'heia',
          label: 'Vérifier que les repas sont sûrs',
          description: 'Analyser ce qu’il y a dans les plats et les emballages, et contrôler que les frigos gardent bien le froid.',
          type: 'choisir', prompt: 'Que contrôles-tu en premier ?',
          options: ['La température du frigo', 'Les emballages', 'Les sauces maison'],
          result: 'Tout est en ordre. Tu notes tes mesures pour la semaine suivante.',
          alt: 'Le frigo chauffe un peu. Tu le règles avant midi.', altOption: 1,
          interests: { [I.experimenter]: 1, [I.precision]: 1, [I.chiffres]: 0.5, [I.technique]: 0.5 },
        }),
        role({
          id: 'ecole-accueil', programmeId: 'ba_hets_ts', trackId: 'hets',
          label: 'Faire du coin repas un lieu pour tout le monde',
          description: 'Animer le coin repas avec les élèves : tables mélangées, règles choisies ensemble, une place pour les nouveaux.',
          type: 'choisir', prompt: 'Quelle règle proposes-tu aux élèves ?',
          options: ['On mélange les classes', 'On garde une table libre', 'On range ensemble'],
          result: 'Les élèves choisissent leurs règles. Le coin repas leur appartient.',
          alt: 'Un nouvel élève trouve tout de suite une table.', altOption: 2,
          interests: { [I.contacts]: 1, [I.informer]: 1, [I.conseiller]: 0.5, [I.equipe]: 0.5 },
        }),
      ],
    },
  },
  {
    id: 'autonomie',
    kind: 'approfondissement',
    title: 'Léa rentre à la maison',
    intro: 'Après un accident de vélo, Léa sort de l’hôpital. Elle veut retrouver son autonomie et se débrouiller seule chez elle. Plusieurs personnes peuvent l’aider, chacune à sa façon.',
    illustrationId: 'autonomie',
    tags: [],
    scene: {
      id: 'autonomie-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'auto-technique', programmeId: 'ba_heia_gm', trackId: 'heia',
          label: 'Adapter un objet de la maison',
          description: 'Concevoir et fabriquer une poignée ou un outil que Léa peut utiliser d’une seule main, puis l’améliorer avec elle.',
          type: 'choisir', prompt: 'Quelle poignée Léa tient-elle le mieux ?',
          options: ['Une boule ronde', 'Une longue barre', 'Un petit bouton'],
          result: 'Tu fabriques un prototype. Léa le teste et tu l’améliores.',
          alt: 'Léa ouvre sa porte seule, d’une seule main.', altOption: 2,
          interests: { [I.machines]: 1, [I.technique]: 1, [I.construire]: 1, [I.experimenter]: 0.5 },
        }),
        role({
          id: 'auto-pansement', programmeId: 'ba_heds_si', trackId: 'heds',
          label: 'Soigner Léa à la maison',
          description: 'Passer chez Léa pour changer ses pansements et suivre sa guérison, selon le plan prévu avec le médecin et l’équipe soignante.',
          type: 'ordonner', prompt: 'Remets les gestes dans l’ordre.',
          options: ['Se laver les mains', 'Changer le pansement', 'Noter pour l’équipe soignante'],
          result: 'Tu suis le plan prévu avec le médecin. La plaie guérit bien.',
          alt: 'Tu suis le plan prévu avec le médecin. La plaie guérit bien.', altOption: 1,
          interests: { [I.soigner]: 1, [I.contacts]: 1, [I.mains]: 0.5 },
        }),
        role({
          id: 'auto-equilibre', programmeId: 'ba_heds_osteo', trackId: 'heds',
          label: 'Rendre son équilibre au corps de Léa',
          description: 'Observer comment Léa marche et se tient, puis travailler uniquement avec tes mains sur les structures de son corps pour lui rendre son équilibre.',
          type: 'choisir', prompt: 'Léa a mal au genou. Où cherches-tu la cause ?',
          options: ['Au genou', 'À la hanche', 'Au pied'],
          result: 'Tu observes tout son corps. Avec tes mains, tu travailles la zone.',
          alt: 'La cause était à la hanche. Léa marche à nouveau sans boiter.', altOption: 2,
          interests: { [I.soigner]: 1, [I.mains]: 1, [I.physique]: 0.5 },
        }),
        role({
          id: 'auto-entourage', programmeId: 'ba_hets_ts', trackId: 'hets',
          label: 'Soutenir la famille et les proches',
          description: 'Organiser l’aide avec la famille, les voisins et les services de la commune, sans décider à la place de Léa.',
          type: 'choisir', prompt: 'Qui appelles-tu en premier ?',
          options: ['Son frère', 'Sa voisine', 'Son club de sport'],
          result: 'Les proches savent maintenant comment aider Léa.',
          alt: 'La voisine passe chaque matin. Léa se sent moins seule.', altOption: 2,
          interests: { [I.conseiller]: 1, [I.contacts]: 1, [I.equipe]: 0.5 },
        }),
      ],
    },
  },
  {
    id: 'skatepark',
    kind: 'approfondissement',
    title: 'Le skatepark à refaire',
    intro: 'Le skatepark de ta ville est abîmé : des rampes bougent et le sol glisse quand il pleut. La commune veut le refaire pour l’été. Une équipe se met au travail avec les riders.',
    illustrationId: 'skatepark',
    tags: [],
    scene: {
      id: 'skatepark-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'skate-rampe', programmeId: 'ba_heia_gc', trackId: 'heia',
          label: 'Vérifier que la rampe tient',
          description: 'Calculer le poids que la rampe doit supporter et décider où placer les piliers pour qu’elle ne bouge plus.',
          type: 'choisir', prompt: 'Où mets-tu les piliers sous la rampe ?',
          options: ['Aux deux bouts', 'Au milieu', 'Tous les deux mètres'],
          result: 'Tu calcules le poids. Tu ajoutes un pilier au milieu.',
          alt: 'La rampe ne bouge plus, même avec dix skateurs.', altOption: 3,
          interests: { [I.construire]: 1, [I.precision]: 1, [I.chiffres]: 1, [I.technique]: 0.5, [I.deplacer]: 0.5 },
        }),
        role({
          id: 'skate-pieces', programmeId: 'ba_heia_gm', trackId: 'heia',
          label: 'Fabriquer les pièces des modules',
          description: 'Dessiner, découper et assembler les cadres en métal des modules, pour qu’ils soient solides et démontables.',
          type: 'ordonner', prompt: 'Dans quel ordre assembles-tu le module ?',
          options: ['Le cadre en métal', 'Les vis', 'La plaque de glisse'],
          result: 'Le module est solide. On peut le démonter l’hiver.',
          alt: 'Le module est solide. On peut le démonter l’hiver.', altOption: 1,
          interests: { [I.machines]: 1, [I.technique]: 1, [I.experimenter]: 0.5, [I.metal]: 0.5, [I.construire]: 0.5 },
        }),
        role({
          id: 'skate-sol', programmeId: 'ba_heia_chimie', trackId: 'heia',
          label: 'Choisir un sol qui ne glisse pas',
          description: 'Tester plusieurs revêtements sous la pluie, mesurer lequel accroche le mieux et améliorer le mélange.',
          type: 'choisir', prompt: 'Quel sol testes-tu sous la pluie ?',
          options: ['Du béton lisse', 'Une résine avec du sable', 'Du bois verni'],
          result: 'Ça glisse encore. Tu mesures et tu testes un autre mélange.',
          alt: 'Le nouveau sol accroche, même mouillé.', altOption: 2,
          interests: { [I.experimenter]: 1, [I.precision]: 1, [I.technique]: 0.5, [I.chiffres]: 0.5 },
        }),
        role({
          id: 'skate-argent', programmeId: 'ba_heg_ee', trackId: 'heg',
          label: 'Trouver l’argent des travaux',
          description: 'Établir le budget des travaux, puis convaincre des entreprises de la région de les financer.',
          type: 'choisir', targetCount: 2, prompt: 'Choisis deux sponsors à contacter.',
          options: ['Le magasin de sport', 'La boulangerie', 'La banque', 'Le club de hockey'],
          result: 'Les travaux sont payés. Le skatepark ouvre en été.',
          alt: 'Le magasin de sport offre aussi des casques.', altOption: 1,
          interests: { [I.chiffres]: 1, [I.diriger]: 1, [I.organiser]: 0.5, [I.langues]: 0.3 },
        }),
      ],
    },
  },
  {
    id: 'energie',
    kind: 'approfondissement',
    title: 'Une école qui économise l’énergie',
    intro: 'Ton école paie trop d’électricité et de chauffage. La direction veut économiser sans que personne ait froid en classe. Elle lance un projet avec plusieurs spécialistes.',
    illustrationId: 'energie',
    tags: [],
    scene: {
      id: 'energie-s1',
      prompt: 'Choisis ton rôle',
      choices: [
        role({
          id: 'nrj-solaire', programmeId: 'ba_heia_ge', trackId: 'heia',
          label: 'Installer des panneaux solaires',
          description: 'Choisir où poser les panneaux sur le toit, les raccorder et vérifier combien d’électricité ils produisent.',
          type: 'choisir', prompt: 'De quel côté du toit les poses-tu ?',
          options: ['Au nord', 'Au sud', 'À l’est'],
          result: 'Les panneaux produisent un peu, surtout le matin.',
          alt: 'Plein soleil à midi. L’école produit son électricité.', altOption: 2,
          interests: { [I.electricite]: 1, [I.technique]: 1, [I.diriger]: 0.5 },
        }),
        role({
          id: 'nrj-air', programmeId: 'ba_heia_chimie', trackId: 'heia',
          label: 'Analyser l’air et l’eau de l’école',
          description: 'Mesurer la qualité de l’air dans les classes et de l’eau au robinet, puis suivre les résultats semaine après semaine.',
          type: 'choisir', prompt: 'Où fais-tu ta première mesure ?',
          options: ['Dans une classe pleine', 'À la cantine', 'Au robinet'],
          result: 'Tes mesures sont bonnes. Tu les compares chaque semaine.',
          alt: 'L’air manque en classe. On ouvre au bon moment et on chauffe moins.', altOption: 1,
          interests: { [I.experimenter]: 1, [I.precision]: 1, [I.chiffres]: 0.5, [I.technique]: 0.5 },
        }),
        role({
          id: 'nrj-capteurs', programmeId: 'ba_heia_isc', trackId: 'heia',
          label: 'Créer des capteurs connectés',
          description: 'Programmer de petits capteurs qui éteignent la lumière des salles vides et baissent le chauffage la nuit.',
          type: 'choisir', prompt: 'Que doit faire ton capteur ?',
          options: ['Éteindre la lumière des salles vides', 'Baisser le chauffage la nuit', 'Afficher la consommation'],
          result: 'Ton programme marche. L’école consomme moins.',
          alt: 'Les lumières s’éteignent seules dans les salles vides.', altOption: 1,
          interests: { [I.ordinateur]: 1, [I.organiser]: 0.5 },
        }),
        role({
          id: 'nrj-economies', programmeId: 'ba_heg_ee', trackId: 'heg',
          label: 'Calculer ce que l’école économise',
          description: 'Comparer les factures avant et après les travaux, et montrer à la direction combien le projet fait économiser.',
          type: 'choisir', prompt: 'Quelle facture compares-tu ?',
          options: ['Celle de l’hiver', 'Celle de l’été', 'Celle de toute l’année'],
          result: 'Tu montres les chiffres à la direction. Elle dit oui.',
          alt: 'L’argent économisé paie une sortie de classe.', altOption: 3,
          interests: { [I.chiffres]: 1, [I.organiser]: 1, [I.diriger]: 0.5 },
        }),
      ],
    },
  },
];

export const ROLES_V04: RoleV04[] = MISSIONS_V04.flatMap((m) => m.scene.choices);
export const OPENING_MISSION_IDS = MISSIONS_V04.filter((m) => m.kind === 'ouverture').map((m) => m.id);
