const SCHEDULE_STORAGE_KEY = "minsoc-schedule";

const defaultScheduleData = [];

const cloneScheduleData = (data) => JSON.parse(JSON.stringify(data));

const normalizeScheduleData = (data) => {
  const groups = typeof getStandingsData === "function" ? getStandingsData() : [];
  const teamLookup = new Map();
  groups.forEach((group) => {
    group.teams.forEach((team) => {
      teamLookup.set(`${group.id}:${team.name}`, team.id);
    });
  });

  return data
    .map((match) => {
      if (match.team1Id && match.team2Id) {
        return { ...match };
      }

      if (match.team1 && match.team2 && match.group) {
        return {
          ...match,
          team1Id: teamLookup.get(`${match.group}:${match.team1}`),
          team2Id: teamLookup.get(`${match.group}:${match.team2}`)
        };
      }

      return null;
    })
    .filter((match) => match && match.team1Id && match.team2Id);
};

const loadScheduleFromStorage = () => {
  const stored = localStorage.getItem(SCHEDULE_STORAGE_KEY);
  if (!stored) {
    return normalizeScheduleData(cloneScheduleData(defaultScheduleData));
  }

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return normalizeScheduleData(cloneScheduleData(defaultScheduleData));
    }
    return normalizeScheduleData(parsed.map((match) => ({ ...match })));
  } catch (error) {
    return normalizeScheduleData(cloneScheduleData(defaultScheduleData));
  }
};

const saveScheduleToStorage = (data) => {
  localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(data));
};

const scheduleData = loadScheduleFromStorage();
