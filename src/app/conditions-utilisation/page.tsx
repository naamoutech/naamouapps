import { Legal, H } from "@/components/Legal";

export const metadata = { title: "Conditions d'utilisation", description: "Règles d'utilisation des outils gratuits NaamouApps." };

export default function Page() {
  return (
    <Legal title="Conditions d'utilisation" updated="3 décembre 2026">
      <p>Les présentes conditions encadrent l&apos;utilisation du site <b>naamouapps.com</b> et de ses outils (« NaamouApps »), édités par <b>Naamou Group</b>. En utilisant le site, vous acceptez ces conditions. Si vous ne les acceptez pas, n&apos;utilisez pas le site.</p>

      <H>1. Le service</H>
      <p>NaamouApps propose des outils en ligne gratuits, utilisables sans inscription : calculs, factures, documents, images, fichiers PDF, tontine, VPN personnel, etc. La plupart des outils fonctionnent entièrement dans votre navigateur. L&apos;Espace Pro (offres payantes pour les entreprises) fera l&apos;objet de conditions particulières.</p>

      <H>2. Accès et disponibilité</H>
      <p>Le site est accessible gratuitement, à tout moment, sauf maintenance, panne ou cas de force majeure. Nous pouvons modifier, suspendre ou retirer un outil à tout moment, sans préavis. L&apos;accès à internet et les frais de connexion restent à votre charge.</p>

      <H>3. Vos données et vos fichiers</H>
      <p>Les fichiers, photos et informations que vous saisissez sont traités dans votre appareil et ne sont pas envoyés sur nos serveurs. Ils sont enregistrés dans la mémoire de votre navigateur : si vous videz cette mémoire, changez d&apos;appareil ou de navigateur, ils peuvent être perdus. <b>Vous êtes responsable de vos sauvegardes</b> (boutons « Sauvegarder », téléchargements). Voir la <a href="/confidentialite/" className="text-brand underline">Politique de confidentialité</a>.</p>

      <H>4. Utilisation responsable</H>
      <p>Vous vous engagez à utiliser NaamouApps de façon licite et loyale. Il est notamment interdit :</p>
      <ul className="list-disc space-y-1 pl-6">
        <li>de créer de faux documents, de fausses factures, attestations ou signatures, ou d&apos;usurper l&apos;identité d&apos;une personne ou d&apos;une entreprise ;</li>
        <li>d&apos;utiliser les outils pour tromper, frauder ou porter atteinte aux droits d&apos;autrui (droit d&apos;auteur, marques, image, vie privée) ;</li>
        <li>d&apos;utiliser NaamVPN pour des activités illégales ou contraires aux lois du pays où vous vous trouvez ;</li>
        <li>de tenter de perturber le site, d&apos;en contourner la sécurité ou d&apos;en extraire le contenu de façon automatisée et massive.</li>
      </ul>

      <H>5. Outils particuliers</H>
      <ul className="list-disc space-y-1 pl-6">
        <li><b>Lettres, attestations, actes et CV :</b> les modèles sont fournis à titre indicatif. Ils ne remplacent pas un conseil juridique. Faites relire un acte important (vente, bail, reconnaissance de dette) par un notaire ou un juriste.</li>
        <li><b>Signature des documents :</b> la signature ajoutée est une image placée sur le document. Ce n&apos;est pas une signature électronique certifiée.</li>
        <li><b>Taux de change, TVA, prêts, marges, fret :</b> les résultats sont des estimations. Vérifiez les taux et montants réels avant toute transaction ou décision.</li>
        <li><b>Tontine journalière :</b> l&apos;outil aide le collecteur à tenir ses comptes. NaamouApps n&apos;intervient pas dans la collecte, ne garde aucun argent et n&apos;est pas partie à l&apos;accord entre le collecteur et ses clients.</li>
        <li><b>NaamVPN :</b> l&apos;outil génère la configuration d&apos;un VPN installé sur <i>votre</i> serveur. Vous êtes seul responsable de ce serveur, de sa sécurité, de son usage et du respect de la loi applicable. Les clés sont créées dans votre navigateur : gardez-les secrètes.</li>
        <li><b>Détourage et retouche photo :</b> n&apos;utilisez que des images que vous avez le droit de modifier.</li>
      </ul>

      <H>6. Propriété intellectuelle</H>
      <p>Le site, son nom, son logo, ses textes, illustrations et son code sont la propriété de Naamou Group. Toute reproduction sans autorisation est interdite. Les documents, logos et images que <b>vous</b> créez avec les outils vous appartiennent : vous pouvez les utiliser librement, y compris à des fins commerciales, dans le respect de ces conditions.</p>

      <H>7. Responsabilité</H>
      <p>Les outils sont fournis « en l&apos;état », sans garantie de résultat ni d&apos;absence d&apos;erreur. Dans les limites permises par la loi, Naamou Group ne pourra être tenu responsable des dommages directs ou indirects liés à l&apos;utilisation ou à l&apos;impossibilité d&apos;utiliser le site, notamment la perte de données, une erreur de calcul ou l&apos;usage fait des documents créés.</p>

      <H>8. Liens externes</H>
      <p>Certains outils ouvrent des services extérieurs (par exemple une messagerie pour partager un relevé). Ces services ont leurs propres conditions, que nous ne contrôlons pas.</p>

      <H>9. Modification des conditions</H>
      <p>Nous pouvons modifier ces conditions à tout moment. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. Continuer à utiliser le site après une modification vaut acceptation.</p>

      <H>10. Droit applicable et litiges</H>
      <p>En cas de désaccord, nous vous invitons à nous contacter d&apos;abord pour rechercher une solution amiable. À défaut, le litige sera soumis aux juridictions compétentes, selon les règles de droit applicables.</p>

      <H>11. Contact</H>
      <p>Pour toute question : <a href="mailto:contact@naamougroup.com" className="text-brand underline">contact@naamougroup.com</a></p>
    </Legal>
  );
}
