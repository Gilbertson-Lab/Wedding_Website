/* app.js
   The guest list. Each party has:
     id       never change once a party has RSVP'd
     pw       the password on their invitation (matched case-insensitively)
     people   names, in order
     group    optional family group shown under Housemates
     lodging  Villa Barsocchini, Villa Regina or Villa Angelique
     ev       four letters for Wed, Thu, Fri, Sat. Y means invited. */
window.PC_PARTIES = [
  { id: 'patrick', pw: 'lovebug', people: ['Patrick', 'Claire'], lodging: 'Villa Barsocchini', ev: 'YYYY' },
  { id: 'dunn-parents', pw: 'Lucca', people: ['Dad', 'Mom'], group: 'Dunn Family', lodging: 'Villa Barsocchini', ev: 'YYYY' },
  { id: 'andy', pw: 'lena', people: ['Andy', 'Maggie'], group: 'Dunn Family', lodging: 'Villa Barsocchini', ev: 'YYYY' },
  { id: 'chris', pw: 'mabel', people: ['Chris', 'Audrey', 'Conall'], group: 'Dunn Family', lodging: 'Villa Barsocchini', ev: 'YYYY' },
  { id: 'andrew', pw: 'Ilovelarkin', people: ['Andrew', 'Claudelle'], lodging: 'Villa Barsocchini', ev: 'NYNY' },
  { id: 'anna', pw: 'ericliebl', people: ['Anna', 'Ivan'], lodging: 'Villa Barsocchini', ev: 'NYNY' },
  { id: 'molly', pw: 'fritabatidos', people: ['Molly', 'Caleb'], lodging: 'Villa Barsocchini', ev: 'NYNY' },
  { id: 'hannah', pw: 'lasagna', people: ['Hannah', 'Andrew'], lodging: 'Villa Barsocchini', ev: 'NYNY' },
  { id: 'bridget', pw: 'maltaforever', people: ['Bridget', 'Will'], lodging: 'Villa Barsocchini', ev: 'YYYY' },
  { id: 'niall', pw: 'gobirds', people: ['Niall'], lodging: 'Villa Regina', ev: 'NYNY' },
  { id: 'mo', pw: 'yinzer', people: ['Mo'], lodging: 'Villa Regina', ev: 'NYNY' },
  { id: 'bonebrake', pw: 'shadysidehideaway', people: ['Bonebrake', 'Sarah'], lodging: 'Villa Regina', ev: 'NYNY' },
  { id: 'polk', pw: 'gobigred', people: ['Polk'], lodging: 'Villa Regina', ev: 'NYNY' },
  { id: 'zach', pw: 'bushdid911', people: ['Zach'], lodging: 'Villa Regina', ev: 'NYNY' },
  { id: 'barcelo-dad', pw: 'murphybark', people: ['Dad'], group: 'Barcelo Family', lodging: 'Villa Angelique', ev: 'YYYY' },
  { id: 'jake', pw: 'griddy', people: ['Jake', 'Mer', 'Nate'], group: 'Barcelo Family', lodging: 'Villa Angelique', ev: 'YYYY' },
  { id: 'nick', pw: 'christmaslove', people: ['Nick', 'Megan', 'Lowell', 'Elaine', 'Jolene'], group: 'Barcelo Family', lodging: 'Villa Angelique', ev: 'YYYY' },
  { id: 'neal', pw: 'markov', people: ['Neal', 'Susie', 'Leah', 'Cam', 'Creature'], group: 'Barcelo Family', lodging: 'Villa Angelique', ev: 'YYYY' }
];

/* Supabase REST helper. Settings live in config.js. */
window.PC = {
  ready: function () {
    var c = window.PC_CONFIG || {};
    return !!(c.supabaseUrl && c.supabaseKey && c.supabaseUrl.indexOf('YOUR-') === -1);
  },
  sb: function (path, opts) {
    var c = window.PC_CONFIG || {};
    opts = opts || {};
    var headers = { apikey: c.supabaseKey, 'Content-Type': 'application/json' };
    // Older anon keys are JWTs and can also go in Authorization.
    // New publishable keys (sb_publishable_...) must only go in apikey, or Supabase rejects the request.
    if (c.supabaseKey && c.supabaseKey.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + c.supabaseKey;
    headers = Object.assign(headers, opts.headers || {});
    return fetch(c.supabaseUrl.replace(/\/$/, '') + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body
    });
  }
};
