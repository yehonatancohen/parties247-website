/** Entry ages below 18 as the backend stores them: "נוער", or the age GoOut itself states ("15+"). */
export const isTeenAge = (age: string | undefined): boolean => age === 'נוער' || /^1[5-7]\+$/.test(age ?? '');

/** One school's own prom. It is open to under-18s, but only to that school, so it is no answer to "teen parties". */
export const isSchoolProm = (name: string): boolean => /פרום|\bprom\b/i.test(name);
