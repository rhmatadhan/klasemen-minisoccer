import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { db } from "./firebase.js";

const tableColumns = ["Pos", "Tim", "M", "W", "D", "L", "GF", "GA", "GD", "Poin"];
const GROUP_ORDER = ["A", "B", "C", "D"];
const KNOCKOUT_PLACEHOLDERS = {
  qf1: "Juara Grup A vs Runner-Up Grup B",
  qf2: "Juara Grup B vs Runner-Up Grup A",
  qf3: "Juara Grup C vs Runner-Up Grup D",
  qf4: "Juara Grup D vs Runner-Up Grup C"
};

const createElement = (tag, className) => {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  return element;
};

const getTeamInitials = (name) => {
  if (!name) {
    return "??";
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "??";
  }
  const initials = parts.map((part) => part[0]).join("");
  return initials.slice(0, 2).toUpperCase();
};

const createTeamLogo = (name, logoUrl, extraClass = "") => {
  if (logoUrl) {
    const img = createElement("img", `team-logo ${extraClass}`.trim());
    img.src = logoUrl;
    img.alt = name ? `Logo ${name}` : "Logo tim";
    img.loading = "lazy";
    return img;
  }
  const placeholder = createElement("span", `team-logo team-logo-placeholder ${extraClass}`.trim());
  placeholder.textContent = getTeamInitials(name);
  return placeholder;
};

const formatGoalDiff = (value) => {
  if (value > 0) {
    return `+${value}`;
  }
  return `${value}`;
};

const buildTableHeader = () => {
  const thead = createElement("thead");
  const row = createElement("tr");

  tableColumns.forEach((label) => {
    const th = createElement("th");
    th.textContent = label;
    row.appendChild(th);
  });

  thead.appendChild(row);
  return thead;
};

const buildTableBody = (teams, nameMap, logoMap) => {
  const tbody = createElement("tbody");

  teams.forEach((team, index) => {
    const row = createElement("tr", index < 2 ? "top-spot" : "");

    const displayName = (nameMap && nameMap.get(team.id)) || team.name;
    const logoUrl =
      team.logoUrl ||
      (logoMap ? logoMap.get(team.id) : "") ||
      (logoMap ? logoMap.get(team.name) : "") ||
      "";

    const cells = [
      index + 1,
      { type: "team", name: displayName, logoUrl },
      team.mp,
      team.w,
      team.d,
      team.l,
      team.gf,
      team.ga,
      formatGoalDiff(team.gd),
      team.pts
    ];

    cells.forEach((value) => {
      const td = createElement("td");
      if (value && typeof value === "object" && value.type === "team") {
        const wrapper = createElement("div", "team-cell");
        wrapper.appendChild(createTeamLogo(value.name, value.logoUrl));
        const name = createElement("span", "team-name");
        name.textContent = value.name;
        wrapper.appendChild(name);
        td.appendChild(wrapper);
      } else {
        td.textContent = value;
      }
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  return tbody;
};

const createEmptyStats = (team) => ({
  id: team.id,
  name: team.name,
  logoUrl: team.logoUrl || team.logoURL || team.logo || "",
  mp: 0,
  w: 0,
  d: 0,
  l: 0,
  gf: 0,
  ga: 0,
  gd: 0,
  pts: 0
});

const applyMatchResult = (home, away, homeGoals, awayGoals) => {
  home.mp += 1;
  away.mp += 1;
  home.gf += homeGoals;
  home.ga += awayGoals;
  away.gf += awayGoals;
  away.ga += homeGoals;

  if (homeGoals > awayGoals) {
    home.w += 1;
    away.l += 1;
    home.pts += 3;
  } else if (homeGoals < awayGoals) {
    away.w += 1;
    home.l += 1;
    away.pts += 3;
  } else {
    home.d += 1;
    away.d += 1;
    home.pts += 1;
    away.pts += 1;
  }
};

const computeGroupStandings = (group) => {
  const teamMap = new Map();
  group.teams.forEach((team) => {
    teamMap.set(team.id, createEmptyStats(team));
  });

  (group.matches || []).forEach((match) => {
    const homeTeam = teamMap.get(match.homeId);
    const awayTeam = teamMap.get(match.awayId);

    if (!homeTeam || !awayTeam) {
      return;
    }

    applyMatchResult(homeTeam, awayTeam, match.homeGoals, match.awayGoals);
  });

  const standings = Array.from(teamMap.values()).map((team) => ({
    ...team,
    gd: team.gf - team.ga
  }));

  standings.sort((a, b) => {
    if (b.pts !== a.pts) {
      return b.pts - a.pts;
    }
    if (b.gd !== a.gd) {
      return b.gd - a.gd;
    }
    if (b.gf !== a.gf) {
      return b.gf - a.gf;
    }
    return a.name.localeCompare(b.name);
  });

  return standings;
};

const renderGroupCard = (group) => {
  const card = createElement("article", "group-card");
  const header = createElement("div", "group-header");
  const title = createElement("h2");
  const badge = createElement("span", "group-badge");

  title.textContent = group.name;
  badge.textContent = group.id;
  header.appendChild(title);
  header.appendChild(badge);

  const tableWrap = createElement("div", "table-wrap");
  const table = createElement("table", "standings-table");
  const standings = Array.isArray(group.standings)
    ? group.standings
    : computeGroupStandings(group);
  const nameMap = new Map(
    (group.teams || []).map((team) => [team.id, team.name])
  );
  const logoMap = new Map(
    (group.teams || []).map((team) => [
      team.id,
      team.logoUrl || team.logoURL || team.logo || ""
    ])
  );
  table.appendChild(buildTableHeader());
  table.appendChild(buildTableBody(standings, nameMap, logoMap));
  tableWrap.appendChild(table);

  card.appendChild(header);
  card.appendChild(tableWrap);

  return card;
};

const sortGroupsByOrder = (groups) =>
  [...groups].sort((a, b) => {
    const indexA = GROUP_ORDER.indexOf(a.id);
    const indexB = GROUP_ORDER.indexOf(b.id);
    const orderA = indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA;
    const orderB = indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB;
    return orderA - orderB;
  });

const renderStandings = (groups) => {
  const container = document.getElementById("groupGrid");
  if (!container) {
    return;
  }

  container.innerHTML = "";
  sortGroupsByOrder(groups).forEach((group) => {
    container.appendChild(renderGroupCard(group));
  });
};

const buildTeamLookup = (groups) => {
  const lookup = new Map();
  sortGroupsByOrder(groups).forEach((group) => {
    group.teams.forEach((team) => {
      lookup.set(team.id, team.name);
    });
  });
  return lookup;
};

const buildLogoLookup = (groups) => {
  const lookup = new Map();
  sortGroupsByOrder(groups).forEach((group) => {
    (group.teams || []).forEach((team) => {
      if (!team) {
        return;
      }
      if (typeof team === "string") {
        lookup.set(team, "");
        return;
      }
      const logo = team.logoUrl || team.logoURL || team.logo || "";
      lookup.set(team.id, logo);
      lookup.set(team.name, logo);
    });
  });
  return lookup;
};

const buildTeamIndex = (groups) => {
  const index = new Map();
  sortGroupsByOrder(groups).forEach((group) => {
    const idToName = new Map();
    const nameToId = new Map();
    const idToLogo = new Map();
    (group.teams || []).forEach((team, teamIndex) => {
      if (!team) {
        return;
      }
      if (typeof team === "string") {
        idToName.set(team, team);
        nameToId.set(team.toLowerCase(), team);
        return;
      }
      const fallbackId = `${group.id || "G"}${teamIndex + 1}`;
      const teamId = team.id || team.teamId || team.name || fallbackId;
      const teamName = team.name || team.label || teamId;
      const teamLogo = team.logoUrl || team.logoURL || team.logo || "";
      idToName.set(teamId, teamName);
      nameToId.set(teamName.toLowerCase(), teamId);
      nameToId.set(teamId.toLowerCase(), teamId);
      nameToId.set(`tim ${teamId}`.toLowerCase(), teamId);
      idToLogo.set(teamId, teamLogo);
    });
    index.set(group.id, { idToName, nameToId, idToLogo });
  });
  return index;
};

const resolveTeamIdFromName = (rawName, groupIndex) => {
  if (!rawName || !groupIndex) {
    return "";
  }
  const normalized = rawName.trim().toLowerCase();
  if (groupIndex.nameToId.has(normalized)) {
    return groupIndex.nameToId.get(normalized);
  }
  const legacyMatch = normalized.match(/tim\s*([a-d])\s*(\d+)/i);
  if (legacyMatch) {
    const candidate = `${legacyMatch[1].toUpperCase()}${legacyMatch[2]}`;
    if (groupIndex.idToName.has(candidate)) {
      return candidate;
    }
  }
  return "";
};

const normalizeMatchTeamIds = (matches, groups) => {
  if (!Array.isArray(matches)) {
    return { matches: [], changed: false };
  }

  const teamIndex = buildTeamIndex(groups);
  let changed = false;

  const nextMatches = matches.map((match) => {
    if (!match || !match.group) {
      return match;
    }
    const groupIndex = teamIndex.get(match.group);
    const homeTeamId =
      match.homeTeamId ||
      match.team1Id ||
      resolveTeamIdFromName(match.home, groupIndex);
    const awayTeamId =
      match.awayTeamId ||
      match.team2Id ||
      resolveTeamIdFromName(match.away, groupIndex);

    const nextMatch = {
      ...match,
      homeTeamId: homeTeamId || null,
      awayTeamId: awayTeamId || null
    };

    if (match.home || match.away || match.team1Id || match.team2Id) {
      delete nextMatch.home;
      delete nextMatch.away;
      delete nextMatch.team1Id;
      delete nextMatch.team2Id;
      changed = true;
    }

    if (match.homeTeamId !== nextMatch.homeTeamId || match.awayTeamId !== nextMatch.awayTeamId) {
      changed = true;
    }

    return nextMatch;
  });

  return { matches: nextMatches, changed };
};

const normalizeKnockoutTeamIds = (knockoutMatches, groups) => {
  if (!knockoutMatches || typeof knockoutMatches !== "object") {
    return { matches: {}, changed: false };
  }

  const teamIndex = buildTeamIndex(groups);
  const globalIndex = {
    idToName: new Map(),
    nameToId: new Map()
  };
  teamIndex.forEach((value) => {
    value.idToName.forEach((name, id) => globalIndex.idToName.set(id, name));
    value.nameToId.forEach((id, key) => globalIndex.nameToId.set(key, id));
  });

  let changed = false;
  const nextMatches = Object.entries(knockoutMatches).reduce((result, [key, match]) => {
    if (!match) {
      return result;
    }

    const homeTeamId =
      match.homeTeamId ||
      resolveTeamIdFromName(match.home, globalIndex);
    const awayTeamId =
      match.awayTeamId ||
      resolveTeamIdFromName(match.away, globalIndex);

    const nextMatch = {
      ...match,
      homeTeamId: homeTeamId || null,
      awayTeamId: awayTeamId || null
    };

    if (match.home || match.away) {
      delete nextMatch.home;
      delete nextMatch.away;
      changed = true;
    }
    if (match.homeTeamId !== nextMatch.homeTeamId || match.awayTeamId !== nextMatch.awayTeamId) {
      changed = true;
    }

    result[key] = nextMatch;
    return result;
  }, {});

  return { matches: nextMatches, changed };
};

const parseMatchDate = (match) => new Date(`${match.date}T${match.time}:00`);

const isTodayMatch = (matchDate) => {
  const today = new Date();
  return (
    matchDate.getFullYear() === today.getFullYear() &&
    matchDate.getMonth() === today.getMonth() &&
    matchDate.getDate() === today.getDate()
  );
};

const createScheduleItem = (match, teamLookup, logoLookup) => {
  const item = createElement("div", "match-item schedule-card-item");
  const matchDate = parseMatchDate(match);

  if (isTodayMatch(matchDate)) {
    item.classList.add("match-today");
  }

  const group = createElement("div", "schedule-group");
  const groupPill = createElement("span", "group-pill");
  groupPill.textContent = `Grup ${match.group}`;
  group.appendChild(groupPill);

  const statusBadge = createElement("span", "schedule-status");
  statusBadge.textContent = match.status === "live" ? "LIVE" : match.status;
  statusBadge.classList.add(`schedule-status-${match.status || "scheduled"}`);

  const teamsRow = createElement("div", "schedule-teams");
  const home = createElement("span", "schedule-team");
  const score = createElement("span", "schedule-score");
  const away = createElement("span", "schedule-team is-away");

  const homeTeamId = match.homeTeamId || match.team1Id || "";
  const awayTeamId = match.awayTeamId || match.team2Id || "";
  const team1Name = teamLookup.get(homeTeamId) || match.home || "TBD";
  const team2Name = teamLookup.get(awayTeamId) || match.away || "TBD";
  const team1Logo = logoLookup ? logoLookup.get(homeTeamId) || logoLookup.get(team1Name) : "";
  const team2Logo = logoLookup ? logoLookup.get(awayTeamId) || logoLookup.get(team2Name) : "";

  home.appendChild(createTeamLogo(team1Name, team1Logo));
  const homeName = createElement("span", "schedule-team-name");
  homeName.textContent = team1Name;
  home.appendChild(homeName);

  away.appendChild(createTeamLogo(team2Name, team2Logo));
  const awayName = createElement("span", "schedule-team-name");
  awayName.textContent = team2Name;
  away.appendChild(awayName);

  if (match.status === "finished" || match.status === "live") {
    const homeScore = match.homeScore ?? match.score1 ?? 0;
    const awayScore = match.awayScore ?? match.score2 ?? 0;
    score.textContent = `${homeScore} - ${awayScore}`;
  } else {
    score.textContent = "VS";
  }

  teamsRow.appendChild(home);
  teamsRow.appendChild(score);
  teamsRow.appendChild(away);

  const time = createElement("div", "schedule-time");
  time.textContent = `${match.date} | ${match.time}`;

  item.appendChild(group);
  item.appendChild(statusBadge);
  item.appendChild(teamsRow);
  item.appendChild(time);

  return item;
};

const renderScheduleList = (matches, containerId, teamLookup, logoLookup) => {
  const container = document.getElementById(containerId);
  if (!container) {
    return;
  }

  container.innerHTML = "";
  if (matches.length === 0) {
    const empty = createElement("div", "match-time");
    empty.textContent = "Belum ada jadwal.";
    container.appendChild(empty);
    return;
  }

  matches.forEach((match) => {
    container.appendChild(createScheduleItem(match, teamLookup, logoLookup));
  });
};

const renderSchedule = (matches, teamLookup, logoLookup) => {
  const sorted = [...matches].sort((a, b) => parseMatchDate(a) - parseMatchDate(b));
  const upcoming = sorted.filter(
    (match) => match.status === "scheduled" || match.status === "live"
  );
  const finished = sorted.filter((match) => match.status === "finished");

  renderScheduleList(upcoming, "upcomingList", teamLookup, logoLookup);
  renderScheduleList(finished, "finishedList", teamLookup, logoLookup);
};

let currentGroups = null;
let currentMatches = [];
let currentKnockout = {};

const getActiveGroups = () => currentGroups || getStandingsData();

const refreshSchedule = () => {
  const groups = getActiveGroups();
  const teamLookup = buildTeamLookup(groups);
  const logoLookup = buildLogoLookup(groups);
  renderSchedule(currentMatches, teamLookup, logoLookup);
};

const buildKnockoutView = (knockoutMatches) => {
  const qf1 = {
    id: "qf1",
    label: "QF1",
    home: KNOCKOUT_PLACEHOLDERS.qf1.split(" vs ")[0],
    away: KNOCKOUT_PLACEHOLDERS.qf1.split(" vs ")[1],
    ...knockoutMatches?.qf1
  };
  const qf2 = {
    id: "qf2",
    label: "QF2",
    home: KNOCKOUT_PLACEHOLDERS.qf2.split(" vs ")[0],
    away: KNOCKOUT_PLACEHOLDERS.qf2.split(" vs ")[1],
    ...knockoutMatches?.qf2
  };
  const qf3 = {
    id: "qf3",
    label: "QF3",
    home: KNOCKOUT_PLACEHOLDERS.qf3.split(" vs ")[0],
    away: KNOCKOUT_PLACEHOLDERS.qf3.split(" vs ")[1],
    ...knockoutMatches?.qf3
  };
  const qf4 = {
    id: "qf4",
    label: "QF4",
    home: KNOCKOUT_PLACEHOLDERS.qf4.split(" vs ")[0],
    away: KNOCKOUT_PLACEHOLDERS.qf4.split(" vs ")[1],
    ...knockoutMatches?.qf4
  };

  const sf1 = {
    id: "sf1",
    label: "SF Game 1",
    home: "TBD",
    away: "TBD",
    ...knockoutMatches?.sf1
  };
  const sf2 = {
    id: "sf2",
    label: "SF Game 2",
    home: "TBD",
    away: "TBD",
    ...knockoutMatches?.sf2
  };

  const f3 = {
    id: "f3",
    label: "Final 3 & 4",
    home: "TBD",
    away: "TBD",
    ...knockoutMatches?.f3
  };
  const f1 = {
    id: "f1",
    label: "Final 1 & 2",
    home: "TBD",
    away: "TBD",
    ...knockoutMatches?.f1
  };

  return {
    quarterFinals: [qf1, qf2, qf3, qf4],
    semiFinals: [sf1, sf2],
    finals: [f3, f1]
  };
};

const renderKnockoutBracket = (knockoutMatches, teamLookup, logoLookup) => {
  const container = document.getElementById("knockoutBracket");
  if (!container) {
    return;
  }

  container.innerHTML = "";
  const view = buildKnockoutView(knockoutMatches);

  const createMatchCard = (match) => {
    const card = createElement("div", "knockout-match");
    const label = createElement("div", "knockout-label");
    label.textContent = match.label;

    const teamsRow = createElement("div", "knockout-teams");
    const home = createElement("span", "knockout-team");
    const score = createElement("span", "knockout-score");
    const away = createElement("span", "knockout-team is-away");

    const homeName =
      (match.homeTeamId && teamLookup.get(match.homeTeamId)) || match.home || "TBD";
    const awayName =
      (match.awayTeamId && teamLookup.get(match.awayTeamId)) || match.away || "TBD";
    const homeLogo = logoLookup
      ? logoLookup.get(match.homeTeamId) || logoLookup.get(homeName)
      : "";
    const awayLogo = logoLookup
      ? logoLookup.get(match.awayTeamId) || logoLookup.get(awayName)
      : "";

    home.appendChild(createTeamLogo(homeName, homeLogo));
    const homeText = createElement("span", "knockout-team-name");
    homeText.textContent = homeName;
    home.appendChild(homeText);

    away.appendChild(createTeamLogo(awayName, awayLogo));
    const awayText = createElement("span", "knockout-team-name");
    awayText.textContent = awayName;
    away.appendChild(awayText);

    if (match.status === "finished") {
      const homeScore = match.homeScore ?? 0;
      const awayScore = match.awayScore ?? 0;
      score.textContent = `${homeScore} - ${awayScore}`;
    } else {
      score.textContent = "VS";
    }

    teamsRow.appendChild(home);
    teamsRow.appendChild(score);
    teamsRow.appendChild(away);

    const status = createElement("span", "knockout-status");
    status.textContent = match.status === "live" ? "LIVE" : match.status || "scheduled";
    status.classList.add(`knockout-status-${match.status || "scheduled"}`);

    card.appendChild(label);
    card.appendChild(teamsRow);
    card.appendChild(status);
    return card;
  };

  const renderChampion = (finalMatch) => {
    const logoSlot = document.getElementById("championLogo");
    const nameSlot = document.getElementById("championName");
    if (!logoSlot || !nameSlot) {
      return;
    }

    logoSlot.innerHTML = "";

    if (!finalMatch || finalMatch.status !== "finished") {
      logoSlot.appendChild(createTeamLogo("Menunggu Juara", ""));
      nameSlot.textContent = "Menunggu Juara";
      return;
    }

    const homeScore = Number.isFinite(finalMatch.homeScore) ? finalMatch.homeScore : null;
    const awayScore = Number.isFinite(finalMatch.awayScore) ? finalMatch.awayScore : null;
    if (homeScore === null || awayScore === null || homeScore === awayScore) {
      logoSlot.appendChild(createTeamLogo("Menunggu Juara", ""));
      nameSlot.textContent = "Menunggu Juara";
      return;
    }

    const winnerId = homeScore > awayScore ? finalMatch.homeTeamId : finalMatch.awayTeamId;
    const winnerName = winnerId
      ? teamLookup.get(winnerId)
      : homeScore > awayScore
        ? finalMatch.home
        : finalMatch.away;

    if (!winnerId && !winnerName) {
      logoSlot.appendChild(createTeamLogo("Menunggu Juara", ""));
      nameSlot.textContent = "Menunggu Juara";
      return;
    }

    const winnerLogo = logoLookup
      ? logoLookup.get(winnerId) || logoLookup.get(winnerName)
      : "";
    logoSlot.appendChild(createTeamLogo(winnerName, winnerLogo));
    nameSlot.textContent = winnerName;
  };

  const createColumn = (title, className) => {
    const column = createElement("div", `knockout-column ${className}`);
    const heading = createElement("div", "knockout-label");
    heading.textContent = title;
    column.appendChild(heading);
    return column;
  };

  const qfColumn = createColumn("Quarter Final", "knockout-qf");
  const qfPair1 = createElement("div", "knockout-pair");
  qfPair1.appendChild(createMatchCard(view.quarterFinals[0]));
  qfPair1.appendChild(createMatchCard(view.quarterFinals[1]));
  qfPair1.appendChild(createElement("span", "knockout-connector"));
  qfColumn.appendChild(qfPair1);

  const qfPair2 = createElement("div", "knockout-pair");
  qfPair2.appendChild(createMatchCard(view.quarterFinals[2]));
  qfPair2.appendChild(createMatchCard(view.quarterFinals[3]));
  qfPair2.appendChild(createElement("span", "knockout-connector"));
  qfColumn.appendChild(qfPair2);

  const sfColumn = createColumn("Semi Final", "knockout-sf");
  sfColumn.appendChild(createElement("div", "knockout-spacer knockout-spacer-sm"));
  sfColumn.appendChild(createMatchCard(view.semiFinals[0]));
  sfColumn.appendChild(createElement("div", "knockout-spacer knockout-spacer-lg"));
  sfColumn.appendChild(createMatchCard(view.semiFinals[1]));
  sfColumn.appendChild(createElement("span", "knockout-connector"));

  const finalColumn = createColumn("Final", "knockout-final");
  finalColumn.appendChild(createElement("div", "knockout-spacer knockout-spacer-md"));
  finalColumn.appendChild(createMatchCard(view.finals[0]));
  finalColumn.appendChild(createElement("div", "knockout-spacer knockout-spacer-sm"));
  finalColumn.appendChild(createMatchCard(view.finals[1]));

  container.appendChild(qfColumn);
  container.appendChild(sfColumn);
  container.appendChild(finalColumn);

  renderChampion(view.finals.find((match) => match.id === "f1") || view.finals[1]);
};

const refreshStandings = () => {
  const data = getActiveGroups();
  renderStandings(data);
};

const ensureFirestoreWriteAccess = () => {
  if (window.isAdmin === true) {
    return true;
  }
  alert("Akses ditolak");
  return false;
};

const coerceGroupsArray = (groupsData) => {
  if (Array.isArray(groupsData)) {
    return groupsData;
  }

  if (groupsData && typeof groupsData === "object") {
    return Object.entries(groupsData).map(([groupId, groupValue]) => {
      if (Array.isArray(groupValue)) {
        return {
          id: groupId,
          name: `Grup ${groupId}`,
          teams: groupValue,
          matches: []
        };
      }

      if (groupValue && typeof groupValue === "object") {
        return {
          id: groupValue.id || groupId,
          name: groupValue.name || `Grup ${groupId}`,
          teams: Array.isArray(groupValue.teams) ? groupValue.teams : [],
          matches: Array.isArray(groupValue.matches) ? groupValue.matches : []
        };
      }

      return {
        id: groupId,
        name: `Grup ${groupId}`,
        teams: [],
        matches: []
      };
    });
  }

  return null;
};

const initStandingsIfNeeded = async (docRef, snapshot, groupsArray) => {
  if (!snapshot.exists() || !groupsArray || groupsArray.length === 0) {
    return;
  }

  const data = snapshot.data();
  const standings = data?.standings;
  const hasStandingsKeys = standings && Object.keys(standings).length > 0;
  const hasAnyTeam = hasStandingsKeys
    ? Object.values(standings).some((teams) => Array.isArray(teams) && teams.length > 0)
    : false;

  if (hasAnyTeam) {
    console.log("Standings sudah terisi");
    return;
  }

  const nextStandings = buildFirestoreStandings(groupsArray);
  if (!nextStandings) {
    return;
  }

  if (!ensureFirestoreWriteAccess()) {
    return;
  }

  await setDoc(docRef, { standings: nextStandings }, { merge: true });
  console.log("Init standings isi tim");
};

const loadTournamentData = async () => {
  try {
    const docRef = doc(db, "tournament", "main");
    const snapshot = await getDoc(docRef);

    if (snapshot.exists()) {
      const data = snapshot.data();
      const groupsData = data?.groups;
      const groupsArray = coerceGroupsArray(groupsData);
      const standingsData = data?.standings;
      currentMatches = Array.isArray(data?.matches) ? data.matches : [];
      currentKnockout = {};
      try {
        const knockoutRef = doc(db, "knockoutMatches", "main");
        const knockoutSnapshot = await getDoc(knockoutRef);
        if (knockoutSnapshot.exists()) {
          const knockoutData = knockoutSnapshot.data();
          currentKnockout = knockoutData?.matches || {};
        }
      } catch (error) {
        console.log("Knockout Firestore error:", error);
      }
      const groupsWithStandings = Array.isArray(groupsArray)
        ? groupsArray.map((group) => {
            const standings = standingsData?.[group.id];
            if (Array.isArray(standings)) {
              return { ...group, standings };
            }
            return group;
          })
        : groupsArray;

      await initStandingsIfNeeded(docRef, snapshot, groupsArray);

      if (groupsWithStandings && groupsWithStandings.length > 0) {
        console.log("Pakai data Firestore");
        if (window.normalizeStandingsData) {
          const normalized = window.normalizeStandingsData(groupsWithStandings);
          currentGroups = Array.isArray(normalized)
            ? normalized.map((group) => {
                const standings = standingsData?.[group.id];
                if (Array.isArray(standings)) {
                  return { ...group, standings };
                }
                return group;
              })
            : normalized;
        } else {
          currentGroups = groupsWithStandings;
        }
        const normalizedMatches = normalizeMatchTeamIds(currentMatches, currentGroups);
        currentMatches = normalizedMatches.matches;

        const normalizedKnockout = normalizeKnockoutTeamIds(currentKnockout, currentGroups);
        currentKnockout = normalizedKnockout.matches;

        if ((normalizedMatches.changed || normalizedKnockout.changed) && ensureFirestoreWriteAccess()) {
          try {
            await setDoc(docRef, { matches: currentMatches }, { merge: true });
            if (normalizedKnockout.changed) {
              const knockoutRef = doc(db, "knockoutMatches", "main");
              await setDoc(knockoutRef, { matches: currentKnockout }, { merge: true });
            }
          } catch (writeError) {
            console.log("Migrasi match error:", writeError);
          }
        }

        renderStandings(currentGroups);
        renderKnockoutBracket(
          currentKnockout,
          buildTeamLookup(currentGroups),
          buildLogoLookup(currentGroups)
        );
        return currentGroups;
      }
    }
  } catch (error) {
    console.log("Firestore error:", error);
  }


  if (window.getLocalStorageStandings) {
    const localData = window.getLocalStorageStandings();
    if (localData) {
      console.log("Fallback ke LocalStorage");
      currentMatches = [];
      currentKnockout = {};
      currentGroups = localData;
      renderStandings(currentGroups);
      renderKnockoutBracket(
        currentKnockout,
        buildTeamLookup(currentGroups),
        buildLogoLookup(currentGroups)
      );
      return currentGroups;
    }
  }

  console.log("Pakai data default");
  currentMatches = [];
  currentKnockout = {};
  currentGroups = window.getDefaultStandings ? window.getDefaultStandings() : [];
  renderStandings(currentGroups);
  renderKnockoutBracket(
    currentKnockout,
    buildTeamLookup(currentGroups),
    buildLogoLookup(currentGroups)
  );
  return currentGroups;
};

const initAdminLogin = () => {
  const adminLink = document.getElementById("adminLink");
  const modal = document.getElementById("adminModal");
  const closeButton = document.getElementById("adminModalClose");
  const loginButton = document.getElementById("adminLoginButton");
  const passwordInput = document.getElementById("adminPasswordInput");
  const statusMessage = document.getElementById("adminLoginStatus");

  if (!adminLink || !modal || !loginButton || !passwordInput || !statusMessage) {
    return;
  }

  const openModal = () => {
    if (isAdminLocked()) {
      statusMessage.textContent = "Percobaan login habis. Coba lagi nanti.";
      statusMessage.classList.add("status-error");
      modal.classList.add("is-open");
      return;
    }
    statusMessage.textContent = "";
    statusMessage.classList.remove("status-error");
    passwordInput.value = "";
    modal.classList.add("is-open");
    passwordInput.focus();
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
  };

  const handleLogin = () => {
    if (isAdminLocked()) {
      statusMessage.textContent = "Percobaan login habis. Coba lagi nanti.";
      statusMessage.classList.add("status-error");
      return;
    }

    if (passwordInput.value === ADMIN_PASSWORD) {
      setAdminLoggedIn();
      resetAdminAttempts();
      window.location.href = "admin.html";
      return;
    }

    recordAdminFailedAttempt();
    statusMessage.textContent = "Password salah";
    statusMessage.classList.add("status-error");
  };

  adminLink.addEventListener("click", (event) => {
    event.preventDefault();
    openModal();
  });

  loginButton.addEventListener("click", handleLogin);
  passwordInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleLogin();
    }
  });

  if (closeButton) {
    closeButton.addEventListener("click", closeModal);
  }

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });
};

const buildFirestoreStandings = (groupsArray) => {
  if (!Array.isArray(groupsArray) || groupsArray.length === 0) {
    return null;
  }

  return groupsArray.reduce((result, group) => {
    const groupId = group.id || group.group || group.name;
    const teams = Array.isArray(group.teams) ? group.teams : [];

    if (!groupId || teams.length === 0) {
      return result;
    }

    result[groupId] = teams.map((team) => {
      const teamId =
        typeof team === "string" ? team : team.id || team.teamId || team.name;
      const teamName = typeof team === "string" ? team : team.name || team.label || teamId;
      return {
        id: teamId,
        name: teamName,
        main: 0,
        menang: 0,
        seri: 0,
        kalah: 0,
        gol_masuk: 0,
        gol_kebobolan: 0,
        poin: 0
      };
    });

    return result;
  }, {});
};

const normalizeGroupTeamsForStandings = (group) =>
  (group?.teams || []).map((team, index) => {
    if (typeof team === "string") {
      return { id: team, name: team };
    }

    const fallbackId = `${group.id || "G"}${index + 1}`;
    const id = team.id || team.teamId || team.name || fallbackId;
    const name = team.name || team.label || id;
    return { id, name };
  });

const createEmptyMatchStats = (team) => ({
  id: team.id,
  name: team.name,
  mp: 0,
  w: 0,
  d: 0,
  l: 0,
  gf: 0,
  ga: 0,
  gd: 0,
  pts: 0
});

export const rebuildStandingsFromMatches = async () => {
  try {
    if (window.isAdmin !== true) {
      console.warn("Akses reset ditolak");
      return;
    }

    const docRef = doc(db, "tournament", "main");
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) {
      console.log("Firestore doc tidak ditemukan");
      return;
    }

    const data = snapshot.data();
    const groupsArray = coerceGroupsArray(data?.groups) || [];
    const matches = Array.isArray(data?.matches) ? data.matches : [];

    const groupMaps = new Map();
    const groupNameMaps = new Map();

    groupsArray.forEach((group) => {
      const groupId = group.id || group.group || group.name;
      if (!groupId) {
        return;
      }

      const teams = normalizeGroupTeamsForStandings(group);
      const teamMap = new Map();
      const nameToId = new Map();
      teams.forEach((team) => {
        teamMap.set(team.id, createEmptyMatchStats(team));
        nameToId.set(team.name.toLowerCase(), team.id);
        nameToId.set(team.id.toLowerCase(), team.id);
        nameToId.set(`tim ${team.id}`.toLowerCase(), team.id);
      });
      groupMaps.set(groupId, teamMap);
      groupNameMaps.set(groupId, nameToId);
    });

    matches
      .filter((match) => match && match.status === "finished")
      .forEach((match) => {
        const groupMap = groupMaps.get(match.group);
        if (!groupMap) {
          return;
        }

        const nameMap = groupNameMaps.get(match.group);
        const homeTeamId =
          match.homeTeamId ||
          match.team1Id ||
          (nameMap ? nameMap.get(String(match.home || "").toLowerCase()) : "");
        const awayTeamId =
          match.awayTeamId ||
          match.team2Id ||
          (nameMap ? nameMap.get(String(match.away || "").toLowerCase()) : "");

        if (!homeTeamId || !awayTeamId) {
          return;
        }

        if (match.homeScore === null || match.homeScore === undefined) {
          return;
        }
        if (match.awayScore === null || match.awayScore === undefined) {
          return;
        }

        const homeScore = Number(match.homeScore);
        const awayScore = Number(match.awayScore);
        if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) {
          return;
        }

        if (homeScore < 0 || awayScore < 0) {
          return;
        }

        const home = groupMap.get(homeTeamId);
        const away = groupMap.get(awayTeamId);

        home.mp += 1;
        away.mp += 1;
        home.gf += homeScore;
        home.ga += awayScore;
        away.gf += awayScore;
        away.ga += homeScore;

        if (homeScore > awayScore) {
          home.w += 1;
          away.l += 1;
          home.pts += 3;
        } else if (homeScore < awayScore) {
          away.w += 1;
          home.l += 1;
          away.pts += 3;
        } else {
          home.d += 1;
          away.d += 1;
          home.pts += 1;
          away.pts += 1;
        }
      });

    const standings = {};

    groupMaps.forEach((teamMap, groupId) => {
      const teams = Array.from(teamMap.values()).map((team) => ({
        ...team,
        gd: team.gf - team.ga
      }));

      teams.sort((a, b) => {
        if (b.pts !== a.pts) {
          return b.pts - a.pts;
        }
        if (b.gd !== a.gd) {
          return b.gd - a.gd;
        }
        if (b.gf !== a.gf) {
          return b.gf - a.gf;
        }
        return a.name.localeCompare(b.name);
      });

      standings[groupId] = teams;
    });

    await setDoc(docRef, { standings }, { merge: true });
  } catch (error) {
    console.log("Rebuild standings error:", error);
  }
};

export const resetStandingsFromGroups = async () => {
  try {
    if (window.isAdmin !== true) {
      console.warn("Akses reset ditolak");
      return;
    }

    const confirmed = window.confirm("Yakin reset semua data?");
    if (!confirmed) {
      return;
    }

    const docRef = doc(db, "tournament", "main");
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) {
      console.log("Firestore doc tidak ditemukan");
      return;
    }

    const data = snapshot.data();
    const groupsData = data?.groups;
    const groupsArray = coerceGroupsArray(groupsData);

    const nextStandings = buildFirestoreStandings(groupsArray);
    if (!nextStandings) {
      console.log("Groups kosong, reset dibatalkan");
      return;
    }

    await setDoc(docRef, { standings: nextStandings }, { merge: true });
    console.log("Standings di-reset dari groups");
  } catch (error) {
    console.log("Reset standings error:", error);
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  await loadTournamentData();
  refreshSchedule();
  if (typeof ADMIN_PASSWORD !== "undefined") {
    initAdminLogin();
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === "minsoc-standings") {
    refreshStandings();
    refreshSchedule();
  }
  if (event.key === "minsoc-schedule") {
    refreshSchedule();
  }
});
