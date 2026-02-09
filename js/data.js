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

const createTeam = (id, name) => ({
  id,
  name,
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
    matches: [
      { homeId: "A1", awayId: "A2", homeGoals: 2, awayGoals: 1 },
      { homeId: "A3", awayId: "A4", homeGoals: 1, awayGoals: 1 },
      { homeId: "A1", awayId: "A3", homeGoals: 3, awayGoals: 0 },
      { homeId: "A2", awayId: "A4", homeGoals: 2, awayGoals: 0 },
      { homeId: "A1", awayId: "A4", homeGoals: 2, awayGoals: 1 },
      { homeId: "A2", awayId: "A3", homeGoals: 1, awayGoals: 2 }
    ]
  },
  {
    id: "B",
    name: "Grup B",
    teams: generateDefaultTeams("B"),
    matches: [
      { homeId: "B1", awayId: "B2", homeGoals: 2, awayGoals: 0 },
      { homeId: "B3", awayId: "B4", homeGoals: 1, awayGoals: 1 },
      { homeId: "B1", awayId: "B3", homeGoals: 3, awayGoals: 1 },
      { homeId: "B2", awayId: "B4", homeGoals: 2, awayGoals: 1 },
      { homeId: "B1", awayId: "B4", homeGoals: 3, awayGoals: 1 },
      { homeId: "B2", awayId: "B3", homeGoals: 1, awayGoals: 2 }
    ]
  },
  {
    id: "C",
    name: "Grup C",
    teams: generateDefaultTeams("C"),
    matches: [
      { homeId: "C1", awayId: "C2", homeGoals: 2, awayGoals: 1 },
      { homeId: "C3", awayId: "C4", homeGoals: 1, awayGoals: 1 },
      { homeId: "C1", awayId: "C3", homeGoals: 1, awayGoals: 0 },
      { homeId: "C2", awayId: "C4", homeGoals: 3, awayGoals: 1 },
      { homeId: "C1", awayId: "C4", homeGoals: 3, awayGoals: 0 },
      { homeId: "C2", awayId: "C3", homeGoals: 1, awayGoals: 2 }
    ]
  },
  {
    id: "D",
    name: "Grup D",
    teams: generateDefaultTeams("D"),
    matches: [
      { homeId: "D1", awayId: "D2", homeGoals: 2, awayGoals: 1 },
      { homeId: "D3", awayId: "D4", homeGoals: 1, awayGoals: 1 },
      { homeId: "D1", awayId: "D3", homeGoals: 2, awayGoals: 1 },
      { homeId: "D2", awayId: "D4", homeGoals: 2, awayGoals: 0 },
      { homeId: "D1", awayId: "D4", homeGoals: 3, awayGoals: 1 },
      { homeId: "D2", awayId: "D3", homeGoals: 1, awayGoals: 2 }
    ]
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
    return createTeam(id, team.name || `Tim ${fallbackIdPrefix}${index + 1}`);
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

const getStandingsData = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return normalizeData(defaultStandingsData);
  }

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return normalizeData(defaultStandingsData);
    }
    return normalizeData(parsed);
  } catch (error) {
    return normalizeData(defaultStandingsData);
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
