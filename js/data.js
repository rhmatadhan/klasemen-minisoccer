const STORAGE_KEY = "minsoc-standings";

const teamTemplate = {
  mp: 0,
  w: 0,
  d: 0,
  l: 0,
  gf: 0,
  ga: 0,
  pts: 0
};

const createTeam = (id, name, logoUrl = "") => ({
  id,
  name,
  logoUrl,
  ...teamTemplate
});

const generateDefaultTeams = (groupId) =>
  Array.from({ length: 4 }, (_, index) => {
    const teamNumber = index + 1;
    return createTeam(`${groupId}${teamNumber}`, `Tim ${groupId}${teamNumber}`);
  });

const defaultStandingsData = [
  {
    id: "A",
    name: "Grup A",
    teams: generateDefaultTeams("A"),
    matches: []
  },
  {
    id: "B",
    name: "Grup B",
    teams: generateDefaultTeams("B"),
    matches: []
  },
  {
    id: "C",
    name: "Grup C",
    teams: generateDefaultTeams("C"),
    matches: []
  },
  {
    id: "D",
    name: "Grup D",
    teams: generateDefaultTeams("D"),
    matches: []
  }
];

const cloneData = (data) => JSON.parse(JSON.stringify(data));

const normalizeTeams = (group) => {
  const fallbackIdPrefix = group.id || "G";
  return (group.teams || []).map((team, index) => {
    if (typeof team === "string") {
      return createTeam(`${fallbackIdPrefix}${index + 1}`, team);
    }

    const id = team.id || `${fallbackIdPrefix}${index + 1}`;
    const logoUrl = team.logoUrl || team.logoURL || team.logo || "";
    return createTeam(id, team.name || `Tim ${fallbackIdPrefix}${index + 1}`, logoUrl);
  });
};

const normalizeMatches = (group, teams) => {
  const nameToId = new Map(teams.map((team) => [team.name, team.id]));
  return Array.isArray(group.matches)
    ? group.matches
        .map((match) => {
          if (match.homeId && match.awayId) {
            return {
              homeId: match.homeId,
              awayId: match.awayId,
              homeGoals: match.homeGoals,
              awayGoals: match.awayGoals
            };
          }

          if (match.home && match.away) {
            return {
              homeId: nameToId.get(match.home),
              awayId: nameToId.get(match.away),
              homeGoals: match.homeGoals,
              awayGoals: match.awayGoals
            };
          }

          return null;
        })
        .filter((match) => match && match.homeId && match.awayId)
    : [];
};

const normalizeData = (data) =>
  data.map((group) => {
    const teams = normalizeTeams(group);
    const matches = normalizeMatches(group, teams);
    return {
      id: group.id,
      name: group.name,
      teams,
      matches
    };
  });

const generateEmptyData = () =>
  ["A", "B", "C", "D"].map((groupId) => ({
    id: groupId,
    name: `Grup ${groupId}`,
    teams: generateDefaultTeams(groupId),
    matches: []
  }));

const getLocalStorageStandings = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return null;
    }
    return normalizeData(parsed);
  } catch (error) {
    return null;
  }
};

const getDefaultStandings = () => normalizeData(generateEmptyData());

const getStandingsData = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initialData = generateEmptyData();
    saveStandingsData(initialData);
    return normalizeData(initialData);
  }

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      const initialData = generateEmptyData();
      saveStandingsData(initialData);
      return normalizeData(initialData);
    }
    return normalizeData(parsed);
  } catch (error) {
    const initialData = generateEmptyData();
    saveStandingsData(initialData);
    return normalizeData(initialData);
  }
};

const saveStandingsData = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const resetStandingsData = () => {
  localStorage.removeItem(STORAGE_KEY);
  const resetData = normalizeData(defaultStandingsData).map((group) => ({
    ...group,
    teams: group.teams.map((team) => createTeam(team.id, team.name)),
    matches: []
  }));
  saveStandingsData(resetData);
  return resetData;
};

const standingsData = getStandingsData();

window.getLocalStorageStandings = getLocalStorageStandings;
window.getDefaultStandings = getDefaultStandings;
window.normalizeStandingsData = normalizeData;
