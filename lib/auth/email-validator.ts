/**
 * lib/auth/email-validator.ts
 *
 * Multi-layer email validation for signup:
 *   1. Disposable / temp email domain blocklist
 *   2. Email forwarding alias service blocklist
 *   3. Gmail normalization (dots, +aliases, googlemail)
 *   4. Suspicious domain pattern detection
 */

// ── 1. Disposable / temp email domains ───────────────────────────────────────
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com","mailinater.com","mailinator2.com","suremail.info",
  "tradermail.info","binkmail.com","safetymail.info",
  "guerrillamail.com","guerrillamail.biz","guerrillamail.de","guerrillamail.net",
  "guerrillamail.info","guerrillamail.org","spam4.me","grr.la",
  "sharklasers.com","yepmail.net","tozya.com",
  "10minutemail.com","10minutemail.net","10minutemail.org","10minutemail.co.uk",
  "10minemail.com","10minutemail.de","10minutemail.eu","10minutemail.us",
  "10mail.org","dispostable.com","throwam.com","filzmail.com",
  "temp-mail.org","temp-mail.ru","tempmail.com","tmpmail.net","tmpmail.org",
  "tempinbox.com","tempr.email","tempsky.com","temp.bartdevos.be",
  "fakeinbox.com","fakeinbox.net","fake-mail.com","fakemail.net",
  "tempail.com","mailnull.com","spamhereplease.com",
  "yopmail.com","yopmail.fr","cool.fr.nf","jetable.fr.nf","nospam.ze.tc",
  "nomail.xl.cx","mega.zik.dj","speed.1s.fr","courriel.fr.nf","moncourrier.fr.nf",
  "monemail.fr.nf","monmail.fr.nf",
  "trashmail.at","trashmail.com","trashmail.io","trashmail.me","trashmail.net",
  "trashmail.org","trashmail.xyz","spamex.com","spam.la","bspamfree.org",
  "throwaway.email","burnermail.io","maildrop.cc","mailnesia.com",
  "spamgourmet.com","spamobox.com","notmail.com","no-spam.ws",
  "discard.email","discardmail.com","discardmail.de","mailboxy.fun",
  "crazymailing.com","deadaddress.com","despam.it","devnullmail.com",
  "dump-email.info","dumpmail.de","dumpyemail.com","e4ward.com",
  "emailsensei.com","emailtemporanea.net","emailxfer.com","emz.net",
  "explodemail.com","fastacura.com","filzmail.com","fizmail.com",
  "frapmail.com","front14.org","fudgemail.com","getairmail.com",
  "getmails.eu","getonemail.com","gishpuppy.com","goodbye.email",
  "gustr.com","hatespam.org","helpmail.com","herp.in",
  "hidemail.de","hidzz.com","hmamail.com","hopemail.biz",
  "ieatspam.eu","ieatspam.info","iheartspam.org","inboxproxy.com",
  "incognito.email","inoutmail.de","inoutmail.eu","inoutmail.info",
  "inoutmail.net","insorg.org","internet-e-mail.de",
  "jetable.com","jetable.net","jetable.org","jnxjn.com",
  "jourrapide.com","junk.to","kasmail.com","klassmaster.com",
  "klzlk.com","kludgemush.com","lazyinbox.com","letthemeatspam.com",
  "lifebyfood.com","link2mail.net","lol.ovpn.to","lolfreak.net",
  "losemymail.com","lovemeleaveme.com","m4ilweb.info",
  "mail-filter.com","mail-temporaire.fr","mail1a.de","mailbidon.com",
  "mailbucket.org","mailc.net","mailcat.biz","mailcatch.com",
  "mailde.de","mailde.info","maildu.de","maileimer.de",
  "mailexpire.com","mailf5.com","mailforspam.com","mailfreeonline.com",
  "mailfs.com","mailguard.me","mailhazard.com","mailhazard.us",
  "mailin8r.com","mailismagic.com","mailjunk.cf","mailjunk.eu",
  "mailjunk.ga","mailjunk.gq","mailjunk.ml","mailme.lv",
  "mailme24.com","mailmetrash.com","mailmoat.com","mailms.com",
  "mailnew.com","mailnowapp.com","mailnull.com","mailpokemon.com",
  "mailproxsy.com","mailquack.com","mailrock.biz","mailscrap.com",
  "mailshell.com","mailsiphon.com","mailslapping.com","mailsponge.com",
  "mailtemp.info","mailtothis.com","mailtrash.net","mailzilla.com",
  "mailzilla.org","meltmail.com","messagebeamer.de","mfsa.ru",
  "mierdamail.com","mintemail.com","mobi.web.id","moburl.com",
  "mt2009.com","mt2014.com","myfakeemail.net","mypartyclip.de",
  "myphantomemail.com","mytempemail.com","mytrashmail.com",
  "newfilm.xyz","newtempmail.com","nincsmail.com","nnot.net",
  "nobulk.com","nomail2me.com","nonspam.eu","nopapermail.com",
  "notsharingmy.info","nowmymail.com","nspam.eu",
  "obobbo.com","odnorazovoe.ru","oneoffemail.com","oopi.org",
  "opayq.com","ordinaryamerican.net","otherinbox.com",
  "pecinan.com","pecinan.net","pecinan.org","pjjkp.com",
  "plexolan.de","pooae.com","pookmail.com","postacı.host",
  "privacy.net","privatdemail.net","proxymail.eu","prtnx.com",
  "putthisinyourspamdatabase.com","putthisinyourspamdatabase.net",
  "rcpt.at","re-gister.com","reallymymail.com","receivemail.org",
  "recyclemail.dk","regbypass.comuv.com","rejectmail.com",
  "reliable-mail.com","rklips.com","rtrtr.com",
  "safetypost.de","sandelf.de","selfdestructingmail.com",
  "sendspamhere.com","shieldedmail.com","shitmail.de","shitmail.me",
  "shitmail.org","shortmail.net","sibmail.com","sinnlos-mail.de",
  "skeefmail.com","slopsbox.com","smapfree24.com","smapfree24.de",
  "smapfree24.eu","smapfree24.info","smapfree24.net","smart-mail.info",
  "snakemail.com","sneakemail.com","sneakmail.de","snkmail.com",
  "sofort-mail.de","sogetthis.com","soodonims.com",
  "spamavert.com","spambob.com","spambob.net","spambob.org",
  "spambog.com","spambog.de","spambog.ru","spamcon.org",
  "spamcorptastic.com","spamcowboy.com","spamcowboy.net","spamcowboy.org",
  "spamday.com","spamfree.eu","spamfree24.de","spamfree24.eu",
  "spamfree24.info","spamfree24.net","spamfree24.org","spamgoes.in",
  "spamgourmet.net","spamgourmet.org","spamherelots.com",
  "spamhole.com","spamify.com","spaminator.de","spamkill.info",
  "spaml.com","spaml.de","spammotel.com","spamoff.de",
  "spamoriented.com","spamourmet.com","spamrecycle.com","spamsphere.com",
  "spamspot.com","spamthis.co.uk","spamthisplease.com","spamtrail.com",
  "spamdecoy.net","spoofmail.de","stopspam.org","stuffmail.de",
  "suburbanthug.com","super-auswahl.de","supergreatmail.com",
  "sypharlo.com","tempail.com","tempalias.com",
  "temporaryemail.net","temporaryemail.us","temporaryforwarding.com",
  "temporaryinbox.com","temporarymail.org","tempymail.com",
  "thanksnospam.info","thecloudindex.com","theinternetemail.com",
  "throwaway.email","tmail.io","tmailinator.com","tnltd.net",
  "toiea.com","toomail.biz","topranklist.de","trashdevil.com",
  "trashdevil.de","trashemail.de","trashmailer.com","trayna.com",
  "twinmail.de","tyldd.com","uggsrock.com","umail.net","uroid.com",
  "valemail.net","venompen.com","viditag.com","viral.media",
  "virus.website","voidbay.com","vomoto.com","vpn.st","vubby.com",
  "wasteland.rfc822.org","webemail.me","webm4il.info","wegwerfadresse.de",
  "wegwerf-email.de","wegwerfemails.de","wegwerfemail.com",
  "wegwerfemail.de","willselfdestruct.com","wh4f.org","whyspam.me",
  "wmail.cf","wronghead.com","wuzup.net","wuzupmail.net",
  "xagloo.com","xemaps.com","xents.com","xmaily.com","xoxy.net",
  "xyzfree.net","yapped.net","you-spam.com","yspend.com","yuoia.com",
  "z1p.biz","zehnminutenmail.de","zetmail.com","zippymail.info",
  "zoemail.net","zoemail.org","zomg.info","zzrgg.com",
]);

// ── 2. Email forwarding / alias services ──────────────────────────────────────
const ALIAS_SERVICE_DOMAINS = new Set([
  "simplelogin.com","simplelogin.io","simplelogin.co",
  "anonaddy.com","anonaddy.me","addy.io",
  "relay.firefox.com","mozmail.com",
  "duck.com",
  "privaterelay.appleid.com",
  "fastmail.to",
  "pm.me",
  "forwardemail.net",
  "guerrillamailblock.com","grr.la",
  "spamgourmet.com",
  "burnermail.io",
  "33mail.com",
  "mailnull.com",
  "inboxes.com",
]);

// ── 3. Normalize Gmail / Outlook addresses ────────────────────────────────────
export function normalizeEmail(email: string): string {
  const lower = email.toLowerCase().trim();
  const atIndex = lower.lastIndexOf("@");
  if (atIndex < 0) return lower;

  const localPart = lower.slice(0, atIndex);
  const domain = lower.slice(atIndex + 1);
  const normalizedDomain = domain === "googlemail.com" ? "gmail.com" : domain;

  if (normalizedDomain === "gmail.com") {
    const noDots = localPart.replace(/\./g, "");
    const noAlias = noDots.split("+")[0];
    return `${noAlias}@${normalizedDomain}`;
  }

  if (["outlook.com", "hotmail.com", "live.com"].includes(normalizedDomain)) {
    const noAlias = localPart.split("+")[0];
    return `${noAlias}@${normalizedDomain}`;
  }

  return lower;
}

// ── 4. Main validation ────────────────────────────────────────────────────────
export interface EmailValidationResult {
  valid: boolean;
  error?: string;
  normalized: string;
}

export function validateEmail(rawEmail: string): EmailValidationResult {
  const email = rawEmail.toLowerCase().trim();
  const normalized = normalizeEmail(email);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Invalid email format.", normalized };
  }

  const atIndex = email.lastIndexOf("@");
  const domain = email.slice(atIndex + 1);

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: "Temporary and disposable email addresses are not allowed. Please use a real email.",
      normalized,
    };
  }

  if (ALIAS_SERVICE_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: "Email alias and forwarding services are not allowed. Please use your real email address.",
      normalized,
    };
  }

  // Block suspiciously long random-looking domains
  const suspiciousPattern = /^[a-z0-9]{16,}\.(com|net|org|io|me)$/;
  if (suspiciousPattern.test(domain)) {
    return {
      valid: false,
      error: "This email domain is not allowed. Please use a standard email provider.",
      normalized,
    };
  }

  return { valid: true, normalized };
}