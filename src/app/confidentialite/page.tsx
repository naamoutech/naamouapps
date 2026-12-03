import { Legal, H } from "@/components/Legal";

export const metadata = { title: "Politique de confidentialité", description: "Comment NaamouApps protège vos données : traitement dans votre appareil, aucun compte, aucun pistage." };

export default function Page() {
  return (
    <Legal title="Politique de confidentialité" updated="3 décembre 2026">
      <p>Chez NaamouApps, la règle est simple : <b>vos fichiers et vos informations restent chez vous.</b> Cette politique explique quelles données sont concernées et comment elles sont traitées. Le responsable du site est <b>Naamou Group</b> (<a href="mailto:contact@naamougroup.com" className="text-brand underline">contact@naamougroup.com</a>).</p>

      <H>1. Ce que nous ne collectons pas</H>
      <ul className="list-disc space-y-1 pl-6">
        <li>Pas de compte, pas d&apos;inscription, pas d&apos;adresse e-mail demandée pour utiliser les outils.</li>
        <li>Pas d&apos;envoi de vos fichiers (PDF, photos, documents Word ou Excel, plans) sur nos serveurs : ils sont ouverts et traités dans votre navigateur.</li>
        <li>Pas de publicité ciblée, pas de revente de données, pas d&apos;outil de pistage publicitaire.</li>
      </ul>

      <H>2. Données enregistrées dans votre appareil</H>
      <p>Pour vous éviter de tout ressaisir, certains outils gardent vos informations dans la mémoire de votre navigateur (stockage local) : factures et clients, cartes de tontine, tâches, modèles de lettres, signature, réglages, favoris, configuration NaamVPN, taux de change. Ces données <b>ne nous sont pas transmises</b>. Vous pouvez les effacer à tout moment en vidant les données du site dans votre navigateur. Pensez à les sauvegarder avant.</p>

      <H>3. Données techniques</H>
      <p>Comme tout site web, notre hébergeur reçoit des informations techniques nécessaires à l&apos;affichage des pages (adresse IP, type de navigateur, date et heure, page demandée). Elles servent uniquement au fonctionnement, à la sécurité et à la mesure de fréquentation globale, et sont conservées pour une durée limitée.</p>

      <H>4. Services extérieurs</H>
      <ul className="list-disc space-y-1 pl-6">
        <li><b>Taux de change :</b> le convertisseur interroge un service public de taux pour obtenir les cours du jour. Seule la demande des taux est envoyée, sans aucune donnée personnelle.</li>
        <li><b>Partage :</b> quand vous choisissez d&apos;envoyer un relevé ou un lien par messagerie, c&apos;est l&apos;application de messagerie qui traite ce message, selon sa propre politique.</li>
        <li><b>Détourage photo :</b> le moteur est téléchargé une fois dans votre appareil ; vos photos ne quittent pas votre appareil.</li>
      </ul>

      <H>5. Caméra, notifications et fichiers</H>
      <p>Certains outils peuvent demander l&apos;accès à la caméra (scanner le QR code d&apos;une carte de tontine) ou aux notifications (rappels de tâches). L&apos;accès n&apos;est utilisé que pendant l&apos;action que vous lancez, les images de la caméra ne sont ni enregistrées ni envoyées, et vous pouvez retirer l&apos;autorisation dans les réglages de votre navigateur.</p>

      <H>6. Cookies</H>
      <p>NaamouApps n&apos;utilise pas de cookies publicitaires. Le stockage local décrit plus haut sert uniquement au fonctionnement des outils. Le site peut être installé comme une application et garder une copie de ses pages pour fonctionner hors connexion.</p>

      <H>7. NaamVPN</H>
      <p>Les clés et la configuration de votre VPN sont créées dans votre navigateur et ne sont jamais envoyées à NaamouApps. Votre trafic passe directement entre vos appareils et votre propre serveur : nous n&apos;y avons pas accès.</p>

      <H>8. Espace Pro</H>
      <p>L&apos;Espace Pro, quand il ouvrira, utilisera des comptes et un stockage en ligne pour synchroniser les données des entreprises. Une politique spécifique précisera alors les données collectées, leur durée de conservation et vos droits.</p>

      <H>9. Vos droits</H>
      <p>Comme nous ne détenons pas vos données d&apos;outils, vous en gardez le contrôle total depuis votre appareil. Pour toute question sur vos données, ou pour exercer vos droits d&apos;accès, de rectification ou de suppression lorsqu&apos;ils s&apos;appliquent, écrivez-nous : <a href="mailto:contact@naamougroup.com" className="text-brand underline">contact@naamougroup.com</a>.</p>

      <H>10. Mineurs</H>
      <p>Le site est destiné à un usage général. Les outils ne demandent aucune information d&apos;identité ; les parents restent responsables de l&apos;usage fait par leurs enfants.</p>

      <H>11. Modifications</H>
      <p>Cette politique peut évoluer, notamment avec l&apos;ouverture de l&apos;Espace Pro. La date de mise à jour en haut de page indique la dernière version.</p>
    </Legal>
  );
}
