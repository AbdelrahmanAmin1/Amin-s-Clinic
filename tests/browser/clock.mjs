// Loaded before the server in tests, so it starts at the moment in CLOCK and
// the results don't depend on the day or hour the tests run.
const RealDate = Date;
const ahead = RealDate.parse(process.env.CLOCK) - RealDate.now();

globalThis.Date = class extends RealDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(RealDate.now() + ahead);
  }
  static now() {
    return RealDate.now() + ahead;
  }
};
