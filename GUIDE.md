# Mettre le site Banc bi en ligne (guide débutant)

Tout est gratuit. Compte 45 à 60 minutes la première fois. Ce guide a 5 étapes. Dites-moi où vous en êtes et je vous aide pour la suivante.

Le site fonctionne ainsi : l'électeur choisit un candidat, entre son email et clique sur Voter. Aucun code n'est envoyé. Un email ne peut voter qu'une fois (les alias Gmail comme a.b@gmail.com et ab+1@gmail.com comptent pour la même personne). Les résultats sont publics, mais personne ne peut voir qui a voté pour qui.

## Étape 1. Créer le compte Supabase (la base de données)
1. Allez sur https://supabase.com et cliquez sur "Start your project".
2. Connectez-vous avec GitHub ou votre email.
3. Cliquez sur "New project". Nom : `banc-bi`. Choisissez un mot de passe (notez-le). Région : la plus proche (ex. Paris / Europe West).
4. Attendez 1 à 2 minutes que le projet se crée.

## Étape 2. Créer les tables du vote
1. Dans Supabase, menu de gauche : **SQL Editor** puis "New query".
2. Ouvrez le fichier `schema.sql` de ce dossier, copiez tout, collez dans l'éditeur.
3. Cliquez sur **Run**. Vous devez voir "Success".

## Étape 3. Brancher le site à Supabase
1. Menu de gauche : **Project Settings** puis **API** (ou "Data API").
2. Copiez **Project URL** et la clé **anon public**.
3. Ouvrez `config.js` et remplacez les deux valeurs `COLLER_ICI...`.
4. La clé anon est faite pour être publique, sans danger. Ne copiez JAMAIS la clé `service_role`.

## Étape 4. Mettre le site en ligne (Vercel)
1. Créez un compte gratuit sur https://github.com et un dépôt (repository) `banc-bi`, puis envoyez-y les 5 fichiers (`index.html`, `style.css`, `app.js`, `config.js`, `schema.sql`) : bouton "Add file" > "Upload files".
2. Créez un compte sur https://vercel.com avec votre compte GitHub.
3. "Add New" > "Project" > choisissez le dépôt `banc-bi` > **Deploy**.
4. Vercel vous donne une adresse du type `banc-bi.vercel.app`. C'est le lien à partager.

## Étape 5. Tester puis lancer
1. Votez avec votre propre email et vérifiez que le compteur monte.
2. Essayez de revoter avec le même email : le site doit refuser.
3. Dans Supabase > **Table Editor** > table `votes`, supprimez vos votes de test.
4. **Clôturer le vote** : Table Editor > table `settings` > mettez `is_open` à `false`. Le site affiche alors "Vote clos" et le résultat final. Remettez `true` pour rouvrir.

## À savoir avant le vote officiel
- **Sans code de vérification, la fraude est facile.** Rien ne prouve que l'email appartient à la personne. Quelqu'un peut voter plusieurs fois en écrivant des adresses différentes (même inventées, ex. a1@gmail.com, b2@gmail.com), ou voter à la place d'un autre. Le site bloque seulement : le même email deux fois, les alias Gmail et les emails jetables courants.
- Ne vous fiez pas à ce résultat pour une décision importante. Pour le sécuriser plus tard, on peut ajouter une liste d'électeurs autorisés ou un code par email, sans tout refaire.
- Un compteur public en direct peut influencer les votants. Vous pouvez choisir d'afficher les résultats seulement après la clôture.
- Gardez le mot de passe Supabase en lieu sûr : celui qui y a accès peut modifier les résultats.
