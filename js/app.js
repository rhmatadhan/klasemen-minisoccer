import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { db } from "./firebase.js";

const tableColumns = ["Pos", "Tim", "M", "W", "D", "L", "GF", "GA", "GD", "Poin"];
const GROUP_ORDER = ["A", "B", "C", "D"];

const createElement = (tag, className) => {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  return element;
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

const buildTableBody = (teams) => {
  const tbody = createElement("tbody");

  teams.forEach((team, index) => {
    const row = createElement("tr", index < 2 ? "top-spot" : "");

    const cells = [
      index + 1,
      team.name,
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
      td.textContent = value;
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  return tbody;
};

const createEmptyStats = (team) => ({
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
  table.appendChild(buildTableHeader());
  table.appendChild(buildTableBody(standings));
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

const parseMatchDate = (match) => new Date(`${match.date}T${match.time}:00`);

const isTodayMatch = (matchDate) => {
  const today = new Date();
  return (
    matchDate.getFullYear() === today.getFullYear() &&
    matchDate.getMonth() === today.getMonth() &&
    matchDate.getDate() === today.getDate()
  );
};

const createScheduleItem = (match, teamLookup) => {
  const item = createElement("div", "match-item");
  const matchDate = parseMatchDate(match);

  if (isTodayMatch(matchDate)) {
    item.classList.add("match-today");
  }

  const meta = createElement("div", "match-meta");
  const groupPill = createElement("span", "group-pill");
  const teams = createElement("span", "match-teams");
  const score = createElement("span", "match-score");

  const team1Name = match.home || teamLookup.get(match.team1Id) || "TBD";
  const team2Name = match.away || teamLookup.get(match.team2Id) || "TBD";

  groupPill.textContent = `Grup ${match.group}`;
  teams.textContent = `${team1Name} vs ${team2Name}`;

  if (match.status === "finished") {
    const homeScore = match.homeScore ?? match.score1 ?? 0;
    const awayScore = match.awayScore ?? match.score2 ?? 0;
    score.textContent = `${homeScore} : ${awayScore}`;
  } else {
    score.textContent = "VS";
  }

  meta.appendChild(groupPill);
  meta.appendChild(teams);
  meta.appendChild(score);

  const time = createElement("div", "match-time");
  time.textContent = `${match.date} | ${match.time}`;

  item.appendChild(meta);
  item.appendChild(time);

  return item;
};

const renderScheduleList = (matches, containerId, teamLookup) => {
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
    container.appendChild(createScheduleItem(match, teamLookup));
  });
};

const renderSchedule = (matches, teamLookup) => {
  const sorted = [...matches].sort((a, b) => parseMatchDate(a) - parseMatchDate(b));
  const upcoming = sorted.filter(
    (match) => match.status === "scheduled" || match.status === "live"
  );
  const finished = sorted.filter((match) => match.status === "finished");

  renderScheduleList(upcoming, "upcomingList", teamLookup);
  renderScheduleList(finished, "finishedList", teamLookup);
};

let currentGroups = null;
let currentMatches = [];

const getActiveGroups = () => currentGroups || getStandingsData();

const refreshSchedule = () => {
  const teamLookup = buildTeamLookup(getActiveGroups());
  renderSchedule(currentMatches, teamLookup);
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
        renderStandings(currentGroups);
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
      currentGroups = localData;
      renderStandings(currentGroups);
      return currentGroups;
    }
  }

  console.log("Pakai data default");
  currentMatches = [];
  currentGroups = window.getDefaultStandings ? window.getDefaultStandings() : [];
  renderStandings(currentGroups);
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

    groupsArray.forEach((group) => {
      const groupId = group.id || group.group || group.name;
      if (!groupId) {
        return;
      }

      const teams = normalizeGroupTeamsForStandings(group);
      const teamMap = new Map();
      teams.forEach((team) => {
        teamMap.set(team.name, createEmptyMatchStats(team));
      });
      groupMaps.set(groupId, teamMap);
    });

    matches
      .filter((match) => match && match.status === "finished")
      .forEach((match) => {
        const groupMap = groupMaps.get(match.group);
        if (!groupMap) {
          return;
        }

        if (!groupMap.has(match.home) || !groupMap.has(match.away)) {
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

        const home = groupMap.get(match.home);
        const away = groupMap.get(match.away);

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
