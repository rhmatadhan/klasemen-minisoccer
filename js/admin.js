const adminLogoutButton = document.getElementById("adminLogout");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminPasswordInput = document.getElementById("adminPassword");
const adminLoginStatus = document.getElementById("adminLoginStatus");
const adminLoginCard = document.getElementById("adminLoginCard");
const adminPanel = document.getElementById("adminPanel");
const firestoreMatchForm = document.getElementById("firestoreMatchForm");
const firestoreGroupSelect = document.getElementById("firestoreGroup");
const firestoreHomeSelect = document.getElementById("firestoreHome");
const firestoreAwaySelect = document.getElementById("firestoreAway");
const firestoreDateInput = document.getElementById("firestoreDate");
const firestoreTimeInput = document.getElementById("firestoreTime");
const firestoreMatchStatus = document.getElementById("firestoreMatchStatus");
const firestoreScoreList = document.getElementById("firestoreScoreList");
const firestoreStatusTabs = document.getElementById("firestoreStatusTabs");
const firestoreGroupFilter = document.getElementById("firestoreGroupFilter");
const knockoutAdminList = document.getElementById("knockoutAdminList");
const knockoutSaveAllButton = document.getElementById("knockoutSaveAll");
const teamForm = document.getElementById("teamForm");
const teamGroupSelect = document.getElementById("teamGroupSelect");
const teamNameInputs = [
  document.getElementById("teamName1"),
  document.getElementById("teamName2"),
  document.getElementById("teamName3"),
  document.getElementById("teamName4")
];
const teamLogoInputs = [
  document.getElementById("teamLogo1"),
  document.getElementById("teamLogo2"),
  document.getElementById("teamLogo3"),
  document.getElementById("teamLogo4")
];
const teamLogoFileInputs = [
  document.getElementById("teamLogoFile1"),
  document.getElementById("teamLogoFile2"),
  document.getElementById("teamLogoFile3"),
  document.getElementById("teamLogoFile4")
];
const teamStatusMessage = document.getElementById("teamStatusMessage");

const teamLogoObjectUrls = [null, null, null, null];

let isAdmin = window.isAdmin === true;

const setAdminUIState = (isLoggedIn) => {
  isAdmin = isLoggedIn;
  window.isAdmin = isLoggedIn;

  if (adminLoginCard) {
    adminLoginCard.classList.toggle("is-hidden", isLoggedIn);
  }
  if (adminPanel) {
    adminPanel.classList.toggle("is-hidden", !isLoggedIn);
  }
  if (adminLogoutButton) {
    adminLogoutButton.classList.toggle("is-hidden", !isLoggedIn);
  }
};

const ensureAdminAccess = () => {
  if (isAdmin) {
    return true;
  }
  alert("Akses ditolak");
  return false;
};

const clearTeamStatus = () => {
  if (!teamStatusMessage) {
    return;
  }
  teamStatusMessage.textContent = "";
  teamStatusMessage.classList.remove("status-success", "status-error");
  teamStatusMessage.classList.remove("status-pulse");
};

const setTeamStatus = (message, type) => {
  if (!teamStatusMessage) {
    return;
  }
  teamStatusMessage.textContent = message;
  teamStatusMessage.classList.remove("status-success", "status-error");
  teamStatusMessage.classList.add(type === "error" ? "status-error" : "status-success");
  teamStatusMessage.classList.add("status-pulse");
};

const buildOptions = (select, options) => {
  select.innerHTML = "";
  options.forEach((optionValue) => {
    const option = document.createElement("option");
    const value = typeof optionValue === "string" ? optionValue : optionValue.value;
    const label = typeof optionValue === "string" ? optionValue : optionValue.label;
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  });
};

const buildTeamSelectOptions = (select, options, selectedValue) => {
  if (!select) {
    return;
  }

  select.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = "TBD";
  select.appendChild(emptyOption);

  options.forEach(({ value, label }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  });

  select.value = selectedValue || "";
};

const getTeamInitials = (name) => {
  if (!name) {
    return "??";
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "??";
  }
  return parts.map((part) => part[0]).join("").slice(0, 2).toUpperCase();
};

const createTeamLogoElement = (name, logoUrl) => {
  if (logoUrl) {
    const img = document.createElement("img");
    img.className = "team-logo";
    img.src = logoUrl;
    img.alt = name ? `Logo ${name}` : "Logo tim";
    img.loading = "lazy";
    return img;
  }

  const placeholder = document.createElement("span");
  placeholder.className = "team-logo team-logo-placeholder";
  placeholder.textContent = getTeamInitials(name);
  return placeholder;
};

const getAdminLogoLookup = () => {
  const source = getTeamManagementData();
  const lookup = new Map();
  source.forEach((group) => {
    normalizeFirestoreTeams(group.teams, group.id).forEach((team) => {
      lookup.set(team.name, team.logoUrl || "");
      lookup.set(team.id, team.logoUrl || "");
    });
  });
  return lookup;
};

const getAdminTeamIndex = () => {
  const source = getTeamManagementData();
  const index = new Map();
  source.forEach((group) => {
    const idToName = new Map();
    const nameToId = new Map();
    normalizeFirestoreTeams(group.teams, group.id).forEach((team) => {
      idToName.set(team.id, team.name);
      nameToId.set(team.name.toLowerCase(), team.id);
      nameToId.set(team.id.toLowerCase(), team.id);
      nameToId.set(`tim ${team.id}`.toLowerCase(), team.id);
    });
    index.set(group.id, { idToName, nameToId });
  });
  return index;
};

const getAdminGlobalTeamIndex = () => {
  const source = getTeamManagementData();
  const idToName = new Map();
  const nameToId = new Map();
  source.forEach((group) => {
    normalizeFirestoreTeams(group.teams, group.id).forEach((team) => {
      idToName.set(team.id, team.name);
      nameToId.set(team.name.toLowerCase(), team.id);
      nameToId.set(team.id.toLowerCase(), team.id);
      nameToId.set(`tim ${team.id}`.toLowerCase(), team.id);
    });
  });
  return { idToName, nameToId };
};

const resolveTeamIdFromInput = (value, groupIndex) => {
  if (!value || !groupIndex) {
    return "";
  }
  const normalized = value.trim().toLowerCase();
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

const isValidScore = (value) => Number.isInteger(value) && value >= 0;

const GROUP_ORDER = ["A", "B", "C", "D"];
const MATCH_STATUSES = ["scheduled", "live", "finished"];
const KNOCKOUT_STATUSES = ["scheduled", "live", "finished"];

const KNOCKOUT_PLACEHOLDERS = {
  qf1: "Juara Grup A vs Runner-Up Grup B",
  qf2: "Juara Grup B vs Runner-Up Grup A",
  qf3: "Juara Grup C vs Runner-Up Grup D",
  qf4: "Juara Grup D vs Runner-Up Grup C"
};

const KNOCKOUT_MATCHES = [
  { id: "qf1", label: "QF1" },
  { id: "qf2", label: "QF2" },
  { id: "qf3", label: "QF3" },
  { id: "qf4", label: "QF4" },
  { id: "sf1", label: "SF Game 1" },
  { id: "sf2", label: "SF Game 2" },
  { id: "f3", label: "Final 3 & 4" },
  { id: "f1", label: "Final 1 & 2" }
];

const buildKnockoutDefaults = () =>
  KNOCKOUT_MATCHES.reduce((result, match) => {
    result[match.id] = {
      id: match.id,
      label: match.label,
      homeTeamId: null,
      awayTeamId: null,
      status: "scheduled",
      homeScore: null,
      awayScore: null,
      date: "",
      time: ""
    };
    return result;
  }, {});

let firestoreGroups = [];
let firestoreMatches = [];
let firestoreStandings = {};
let firestoreKnockout = {};
let activeMatchStatus = "scheduled";
let selectedGroup = "A";

const setActiveMatchStatus = (statusValue) => {
  if (!MATCH_STATUSES.includes(statusValue)) {
    return;
  }
  activeMatchStatus = statusValue;
  if (firestoreStatusTabs) {
    Array.from(firestoreStatusTabs.querySelectorAll("button[data-status]")).forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.status === activeMatchStatus);
    });
  }
};

const setSelectedGroup = (groupId) => {
  if (!GROUP_ORDER.includes(groupId)) {
    return;
  }
  selectedGroup = groupId;
  if (firestoreGroupSelect) {
    firestoreGroupSelect.value = groupId;
  }
  if (firestoreGroupFilter) {
    firestoreGroupFilter.value = groupId;
  }
};

const buildKnockoutView = () => {
  const qf1Teams = KNOCKOUT_PLACEHOLDERS.qf1.split(" vs ");
  const qf2Teams = KNOCKOUT_PLACEHOLDERS.qf2.split(" vs ");
  const qf3Teams = KNOCKOUT_PLACEHOLDERS.qf3.split(" vs ");
  const qf4Teams = KNOCKOUT_PLACEHOLDERS.qf4.split(" vs ");

  const qf1 = {
    id: "qf1",
    label: "QF1",
    home: qf1Teams[0],
    away: qf1Teams[1],
    ...firestoreKnockout?.qf1
  };
  const qf2 = {
    id: "qf2",
    label: "QF2",
    home: qf2Teams[0],
    away: qf2Teams[1],
    ...firestoreKnockout?.qf2
  };
  const qf3 = {
    id: "qf3",
    label: "QF3",
    home: qf3Teams[0],
    away: qf3Teams[1],
    ...firestoreKnockout?.qf3
  };
  const qf4 = {
    id: "qf4",
    label: "QF4",
    home: qf4Teams[0],
    away: qf4Teams[1],
    ...firestoreKnockout?.qf4
  };

  const sf1 = {
    id: "sf1",
    label: "SF Game 1",
    home: "TBD",
    away: "TBD",
    ...firestoreKnockout?.sf1
  };
  const sf2 = {
    id: "sf2",
    label: "SF Game 2",
    home: "TBD",
    away: "TBD",
    ...firestoreKnockout?.sf2
  };

  const f3 = {
    id: "f3",
    label: "Final 3 & 4",
    home: "TBD",
    away: "TBD",
    ...firestoreKnockout?.f3
  };
  const f1 = {
    id: "f1",
    label: "Final 1 & 2",
    home: "TBD",
    away: "TBD",
    ...firestoreKnockout?.f1
  };

  return { qf1, qf2, qf3, qf4, sf1, sf2, f3, f1 };
};

const collectKnockoutFormData = () => {
  const matches = buildKnockoutDefaults();

  const fields = document.querySelectorAll("[data-ko-match-id][data-ko-field]");
  fields.forEach((field) => {
    const matchId = field.dataset.koMatchId;
    const key = field.dataset.koField;
    if (!matches[matchId]) {
      return;
    }

    if (key === "homeScore" || key === "awayScore") {
      const raw = field.value.trim();
      matches[matchId][key] = raw === "" ? null : Number.parseInt(raw, 10);
      return;
    }

    if (key === "homeTeamId" || key === "awayTeamId") {
      matches[matchId][key] = field.value.trim() || null;
      return;
    }

    matches[matchId][key] = field.value.trim();
  });

  Object.values(matches).forEach((match) => {
    if (match.status === "scheduled") {
      match.homeScore = null;
      match.awayScore = null;
    }
  });

  return matches;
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

  return [];
};

const normalizeFirestoreTeams = (teams, groupId) =>
  (teams || []).map((team, index) => {
    if (typeof team === "string") {
      return {
        id: team,
        name: team,
        logoUrl: ""
      };
    }

    const fallbackId = `${groupId}${index + 1}`;
    return {
      id: team.id || team.teamId || team.name || fallbackId,
      name: team.name || team.label || team.id || fallbackId,
      logoUrl: team.logoUrl || team.logoURL || team.logo || ""
    };
  });

const updateGroupsMatches = (groupsData, match) => {
  if (!match || !match.group) {
    return groupsData;
  }

  const buildEntry = () => ({
    id: match.id,
    homeId: match.homeTeamId,
    awayId: match.awayTeamId,
    homeGoals: match.homeScore,
    awayGoals: match.awayScore,
    date: match.date,
    time: match.time
  });

  const shouldInclude = match.status === "finished";

  const filterEntries = (entries) =>
    entries.filter((item) => {
      if (!item) {
        return false;
      }
      if (item.id && match.id) {
        return item.id !== match.id;
      }
      if (item.homeId === match.homeTeamId && item.awayId === match.awayTeamId) {
        if (item.date && item.time && match.date && match.time) {
          return item.date !== match.date || item.time !== match.time;
        }
      }
      return true;
    });

  if (Array.isArray(groupsData)) {
    return groupsData.map((group) => {
      const groupId = group.id || group.group || group.name;
      if (groupId !== match.group) {
        return group;
      }

      const nextMatches = filterEntries(Array.isArray(group.matches) ? group.matches : []);

      if (shouldInclude) {
        nextMatches.push(buildEntry());
      }

      return {
        ...group,
        matches: nextMatches
      };
    });
  }

  if (groupsData && typeof groupsData === "object") {
    const nextGroups = { ...groupsData };
    const groupValue = nextGroups[match.group];

    if (Array.isArray(groupValue)) {
      nextGroups[match.group] = {
        id: match.group,
        name: `Grup ${match.group}`,
        teams: groupValue,
        matches: shouldInclude ? [buildEntry()] : []
      };
      return nextGroups;
    }

    if (groupValue && typeof groupValue === "object") {
      const nextMatches = filterEntries(Array.isArray(groupValue.matches) ? groupValue.matches : []);
      if (shouldInclude) {
        nextMatches.push(buildEntry());
      }

      nextGroups[match.group] = {
        ...groupValue,
        matches: nextMatches
      };
    }

    return nextGroups;
  }

  return groupsData;
};

const removeGroupsMatch = (groupsData, matchId) => {
  if (!matchId) {
    return groupsData;
  }

  if (Array.isArray(groupsData)) {
    return groupsData.map((group) => {
      if (!Array.isArray(group.matches)) {
        return group;
      }
      return {
        ...group,
        matches: group.matches.filter((item) => item?.id !== matchId)
      };
    });
  }

  if (groupsData && typeof groupsData === "object") {
    const nextGroups = { ...groupsData };
    Object.keys(nextGroups).forEach((groupKey) => {
      const groupValue = nextGroups[groupKey];
      if (groupValue && typeof groupValue === "object" && Array.isArray(groupValue.matches)) {
        nextGroups[groupKey] = {
          ...groupValue,
          matches: groupValue.matches.filter((item) => item?.id !== matchId)
        };
      }
    });
    return nextGroups;
  }

  return groupsData;
};

const buildFirestoreGroupOptions = () => {
  if (!firestoreGroupSelect) {
    return;
  }

  const orderedGroups = [...firestoreGroups].sort(
    (a, b) => GROUP_ORDER.indexOf(a.id) - GROUP_ORDER.indexOf(b.id)
  );

  firestoreGroupSelect.innerHTML = "";
  if (firestoreGroupFilter) {
    firestoreGroupFilter.innerHTML = "";
  }

  orderedGroups.forEach((group) => {
    const option = document.createElement("option");
    option.value = group.id;
    option.textContent = group.name || `Grup ${group.id}`;
    firestoreGroupSelect.appendChild(option);

    if (firestoreGroupFilter) {
      const filterOption = document.createElement("option");
      filterOption.value = group.id;
      filterOption.textContent = group.name || `Grup ${group.id}`;
      firestoreGroupFilter.appendChild(filterOption);
    }
  });

  const defaultGroup =
    orderedGroups.find((group) => group.id === "A")?.id || orderedGroups[0]?.id;
  if (defaultGroup) {
    setSelectedGroup(defaultGroup);
  }
};

const updateFirestoreTeamOptions = () => {
  if (!firestoreGroupSelect || !firestoreHomeSelect || !firestoreAwaySelect) {
    return;
  }

  const group = firestoreGroups.find((item) => item.id === firestoreGroupSelect.value);
  const teamOptions = group
    ? normalizeFirestoreTeams(group.teams, group.id).map((team) => ({
        value: team.id,
        label: team.name
      }))
    : [];

  buildOptions(firestoreHomeSelect, teamOptions);
  buildOptions(firestoreAwaySelect, teamOptions);

  if (teamOptions.length > 1) {
    firestoreAwaySelect.value = teamOptions[1].value;
  }
};

const loadFirestoreGroups = async () => {
  if (!ensureAdminAccess()) {
    return;
  }

  try {
    const [{ doc, getDoc, setDoc }, { db }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
      import("./firebase.js")
    ]);

    const docRef = doc(db, "tournament", "main");
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      firestoreGroups = [];
      firestoreMatches = [];
      buildFirestoreGroupOptions();
      updateFirestoreTeamOptions();
      renderFirestoreMatches();
      firestoreKnockout = {};
      renderKnockoutAdmin();
      return;
    }

    const data = snapshot.data();
    firestoreGroups = coerceGroupsArray(data?.groups) || [];
    const rawMatches = Array.isArray(data?.matches) ? data.matches : [];
    const teamIndex = getAdminTeamIndex();
    let changed = false;
    const normalizedMatches = rawMatches.map((match) => {
      if (!match || !match.group) {
        return match;
      }
      const groupIndex = teamIndex.get(match.group);
      const homeTeamId =
        match.homeTeamId ||
        match.team1Id ||
        resolveTeamIdFromInput(match.home || "", groupIndex);
      const awayTeamId =
        match.awayTeamId ||
        match.team2Id ||
        resolveTeamIdFromInput(match.away || "", groupIndex);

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
    if (changed) {
      try {
        await setDoc(docRef, { matches: normalizedMatches }, { merge: true });
      } catch (writeError) {
        console.log("Migrasi match admin error:", writeError);
      }
    }
    firestoreMatches = normalizedMatches;
    firestoreStandings = data?.standings || {};
    firestoreKnockout = {};
    buildFirestoreGroupOptions();
    updateFirestoreTeamOptions();
    if (!firestoreMatches.some((match) => match?.status === activeMatchStatus)) {
      const nextStatus =
        MATCH_STATUSES.find((status) => firestoreMatches.some((match) => match?.status === status)) ||
        "scheduled";
      setActiveMatchStatus(nextStatus);
    } else {
      setActiveMatchStatus(activeMatchStatus);
    }
    renderFirestoreMatches();
    await loadKnockoutMatches();
    renderKnockoutAdmin();
    if (teamGroupSelect) {
      fillTeamInputs(teamGroupSelect.value);
    }
  } catch (error) {
    console.log("Load Firestore groups error:", error);
  }
};

const loadKnockoutMatches = async () => {
  if (!ensureAdminAccess()) {
    return;
  }

  try {
    const [{ doc, getDoc }, { db }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
      import("./firebase.js")
    ]);

    const knockoutRef = doc(db, "knockoutMatches", "main");
    const snapshot = await getDoc(knockoutRef);
    if (!snapshot.exists()) {
      firestoreKnockout = {};
      return;
    }

    const data = snapshot.data();
    firestoreKnockout = data?.matches || {};
  } catch (error) {
    console.log("Load knockout matches error:", error);
  }
};

const isValidNonNegativeScore = (value) =>
  Number.isInteger(value) && value >= 0;

const renderFirestoreMatches = () => {
  if (!firestoreScoreList) {
    return;
  }

  firestoreScoreList.innerHTML = "";
  const logoLookup = getAdminLogoLookup();
  const teamIndex = getAdminTeamIndex();

  const list = firestoreMatches.filter(
    (match) =>
      match &&
      match.status === activeMatchStatus &&
      (!selectedGroup || match.group === selectedGroup)
  );
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "match-time";
    empty.textContent = "Tidak ada match.";
    firestoreScoreList.appendChild(empty);
    return;
  }

  list.forEach((match) => {
    const item = document.createElement("div");
    item.className = "admin-match-card";

    const head = document.createElement("div");
    head.className = "admin-match-head";

    const meta = document.createElement("div");
    meta.className = "admin-match-meta";

    const groupIndex = teamIndex.get(match.group);
    const homeTeamName =
      (match.homeTeamId && groupIndex && groupIndex.idToName.get(match.homeTeamId)) ||
      match.home ||
      "TBD";
    const awayTeamName =
      (match.awayTeamId && groupIndex && groupIndex.idToName.get(match.awayTeamId)) ||
      match.away ||
      "TBD";

    const teams = document.createElement("div");
    teams.className = "admin-teams";
    const homeBadge = document.createElement("span");
    homeBadge.className = "admin-team-badge";
    homeBadge.appendChild(
      createTeamLogoElement(
        homeTeamName,
        logoLookup.get(match.homeTeamId) || logoLookup.get(homeTeamName)
      )
    );
    const homeLabel = document.createElement("span");
    homeLabel.textContent = homeTeamName;
    homeBadge.appendChild(homeLabel);

    const versus = document.createElement("span");
    versus.className = "admin-team-versus";
    versus.textContent = "vs";

    const awayBadge = document.createElement("span");
    awayBadge.className = "admin-team-badge is-away";
    awayBadge.appendChild(
      createTeamLogoElement(
        awayTeamName,
        logoLookup.get(match.awayTeamId) || logoLookup.get(awayTeamName)
      )
    );
    const awayLabel = document.createElement("span");
    awayLabel.textContent = awayTeamName;
    awayBadge.appendChild(awayLabel);

    teams.appendChild(homeBadge);
    teams.appendChild(versus);
    teams.appendChild(awayBadge);

    const time = document.createElement("span");
    time.className = "match-score";
    time.textContent = `${match.date} | ${match.time}`;

    const statusPill = document.createElement("span");
    statusPill.className = "admin-match-status";
    statusPill.textContent = match.status || "scheduled";

    meta.appendChild(teams);
    meta.appendChild(time);
    meta.appendChild(statusPill);
    head.appendChild(meta);

    const inputWrap = document.createElement("div");
    inputWrap.className = "admin-score-row";

    const homeScoreLabel = document.createElement("span");
    homeScoreLabel.className = "admin-team-label";
    homeScoreLabel.textContent = homeTeamName;

    const homeInput = document.createElement("input");
    homeInput.type = "number";
    homeInput.min = "0";
    homeInput.step = "1";
    homeInput.placeholder = "Skor home";
    homeInput.className = "admin-score-input";
    homeInput.value = Number.isFinite(match.homeScore) ? match.homeScore : "";

    const divider = document.createElement("span");
    divider.className = "admin-score-divider";
    divider.textContent = "-";

    const awayInput = document.createElement("input");
    awayInput.type = "number";
    awayInput.min = "0";
    awayInput.step = "1";
    awayInput.placeholder = "Skor away";
    awayInput.className = "admin-score-input";
    awayInput.value = Number.isFinite(match.awayScore) ? match.awayScore : "";
    const awayScoreLabel = document.createElement("span");
    awayScoreLabel.className = "admin-team-label";
    awayScoreLabel.textContent = awayTeamName;

    const statusField = document.createElement("select");
    statusField.className = "admin-match-status";
    MATCH_STATUSES.forEach((status) => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      statusField.appendChild(option);
    });
    statusField.value = match.status || "scheduled";

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = match.date || "";
    dateInput.className = "admin-date-input";

    const timeInput = document.createElement("input");
    timeInput.type = "time";
    timeInput.value = match.time || "";
    timeInput.className = "admin-time-input";

    const syncScoreInputs = () => {
      const statusValue = statusField.value;
      const isEditable = statusValue === "live";
      const isLocked = statusValue === "finished";
      homeInput.disabled = !isEditable;
      awayInput.disabled = !isEditable;
      homeInput.readOnly = isLocked;
      awayInput.readOnly = isLocked;
      statusPill.textContent = statusValue;
    };
    syncScoreInputs();
    statusField.addEventListener("change", syncScoreInputs);

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "btn btn-primary";
    saveButton.textContent = "Simpan";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-danger";
    deleteButton.textContent = "Hapus";

    saveButton.addEventListener("click", async () => {
      if (!ensureAdminAccess()) {
        return;
      }

      const statusValue = statusField.value;
      let homeScoreValue = null;
      let awayScoreValue = null;

      if (statusValue === "live" || statusValue === "finished") {
        homeScoreValue = Number.parseInt(homeInput.value, 10);
        awayScoreValue = Number.parseInt(awayInput.value, 10);

        if (!isValidNonNegativeScore(homeScoreValue) || !isValidNonNegativeScore(awayScoreValue)) {
          alert("Skor harus angka dan tidak negatif.");
          return;
        }
      }

      if (!dateInput.value || !timeInput.value) {
        alert("Tanggal dan jam harus diisi.");
        return;
      }

      try {
        const [{ doc, getDoc, setDoc }, { db }] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
          import("./firebase.js")
        ]);

        const docRef = doc(db, "tournament", "main");
        const snapshot = await getDoc(docRef);
        const data = snapshot.exists() ? snapshot.data() : {};
        const existingMatches = Array.isArray(data?.matches) ? data.matches : [];

        const nextMatches = existingMatches.map((item) => {
          if (item?.id !== match.id) {
            return item;
          }
          return {
            ...item,
            homeScore: homeScoreValue,
            awayScore: awayScoreValue,
            status: statusValue,
            date: dateInput.value,
            time: timeInput.value
          };
        });

        const updatedMatch = {
          ...match,
          homeScore: homeScoreValue,
          awayScore: awayScoreValue,
          status: statusValue,
          date: dateInput.value,
          time: timeInput.value
        };

        const nextGroups = updateGroupsMatches(data?.groups, updatedMatch);

        await setDoc(
          docRef,
          {
            matches: nextMatches,
            groups: nextGroups
          },
          { merge: true }
        );
        try {
          const module = await import("./app.js");
          if (module?.rebuildStandingsFromMatches) {
            await module.rebuildStandingsFromMatches();
          }
        } catch (rebuildError) {
          console.log("Rebuild standings error:", rebuildError);
        }
        await loadFirestoreGroups();
      } catch (error) {
        console.log("Update match score error:", error);
      }
    });

    deleteButton.addEventListener("click", async () => {
      if (!ensureAdminAccess()) {
        return;
      }

      const confirmed = window.confirm("Hapus pertandingan ini?");
      if (!confirmed) {
        return;
      }

      try {
        const [{ doc, getDoc, setDoc }, { db }] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
          import("./firebase.js")
        ]);

        const docRef = doc(db, "tournament", "main");
        const snapshot = await getDoc(docRef);
        const data = snapshot.exists() ? snapshot.data() : {};
        const existingMatches = Array.isArray(data?.matches) ? data.matches : [];
        const nextMatches = existingMatches.filter((item) => item?.id !== match.id);
        const nextGroups = removeGroupsMatch(data?.groups, match.id);

        await setDoc(
          docRef,
          {
            matches: nextMatches,
            groups: nextGroups
          },
          { merge: true }
        );
        try {
          const module = await import("./app.js");
          if (module?.rebuildStandingsFromMatches) {
            await module.rebuildStandingsFromMatches();
          }
        } catch (rebuildError) {
          console.log("Rebuild standings error:", rebuildError);
        }
        await loadFirestoreGroups();
      } catch (error) {
        console.log("Delete match error:", error);
      }
    });

    inputWrap.appendChild(homeScoreLabel);
    inputWrap.appendChild(homeInput);
    inputWrap.appendChild(divider);
    inputWrap.appendChild(awayInput);
    inputWrap.appendChild(awayScoreLabel);

    const actions = document.createElement("div");
    actions.className = "admin-match-actions";
    actions.appendChild(statusField);
    actions.appendChild(dateInput);
    actions.appendChild(timeInput);
    actions.appendChild(saveButton);
    actions.appendChild(deleteButton);

    item.appendChild(head);
    item.appendChild(inputWrap);
    item.appendChild(actions);

    firestoreScoreList.appendChild(item);
  });
};

const handleKnockoutSaveAll = async () => {
  if (!ensureAdminAccess()) {
    return;
  }

  const matches = collectKnockoutFormData();
  const invalidScoreMatch = Object.values(matches).find(
    (match) =>
      (match.status === "live" || match.status === "finished") &&
      (!isValidNonNegativeScore(match.homeScore) || !isValidNonNegativeScore(match.awayScore))
  );

  if (invalidScoreMatch) {
    alert("Skor harus angka dan tidak negatif untuk status live/finished.");
    return;
  }

  try {
    const [{ doc, setDoc }, { db }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
      import("./firebase.js")
    ]);

    const docRef = doc(db, "knockoutMatches", "main");
    await setDoc(docRef, { matches }, { merge: true });
    await loadKnockoutMatches();
    renderKnockoutAdmin();
    alert("Knockout berhasil disimpan.");
  } catch (error) {
    console.log("Save knockout matches error:", error);
    alert("Gagal menyimpan data knockout.");
  }
};

const renderKnockoutAdmin = () => {
  if (!knockoutAdminList) {
    return;
  }

  knockoutAdminList.innerHTML = "";
  const view = buildKnockoutView();
  const logoLookup = getAdminLogoLookup();
  const globalIndex = getAdminGlobalTeamIndex();
  const teamOptions = Array.from(globalIndex.idToName.entries())
    .map(([id, name]) => ({ value: id, label: name }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const order = ["qf1", "qf2", "qf3", "qf4", "sf1", "sf2", "f3", "f1"];

  order.forEach((matchId) => {
    const match = view[matchId];
    if (!match) {
      return;
    }

    const card = document.createElement("div");
    card.className = "admin-match-card";

    const head = document.createElement("div");
    head.className = "admin-match-head";

    const meta = document.createElement("div");
    meta.className = "admin-match-meta";

    const label = document.createElement("span");
    label.className = "admin-match-status";
    label.textContent = match.label;

    const resolvedHomeId =
      match.homeTeamId || resolveTeamIdFromInput(match.home || "", globalIndex) || null;
    const resolvedAwayId =
      match.awayTeamId || resolveTeamIdFromInput(match.away || "", globalIndex) || null;
    const homeTeamName =
      (resolvedHomeId && globalIndex.idToName.get(resolvedHomeId)) || match.home || "TBD";
    const awayTeamName =
      (resolvedAwayId && globalIndex.idToName.get(resolvedAwayId)) || match.away || "TBD";

    const teams = document.createElement("div");
    teams.className = "admin-teams";
    const homeBadge = document.createElement("span");
    homeBadge.className = "admin-team-badge";
    homeBadge.appendChild(
      createTeamLogoElement(
        homeTeamName,
        logoLookup.get(match.homeTeamId) || logoLookup.get(homeTeamName)
      )
    );
    const homeName = document.createElement("span");
    homeName.textContent = homeTeamName;
    homeBadge.appendChild(homeName);

    const versus = document.createElement("span");
    versus.className = "admin-team-versus";
    versus.textContent = "vs";

    const awayBadge = document.createElement("span");
    awayBadge.className = "admin-team-badge is-away";
    awayBadge.appendChild(
      createTeamLogoElement(
        awayTeamName,
        logoLookup.get(match.awayTeamId) || logoLookup.get(awayTeamName)
      )
    );
    const awayName = document.createElement("span");
    awayName.textContent = awayTeamName;
    awayBadge.appendChild(awayName);

    teams.appendChild(homeBadge);
    teams.appendChild(versus);
    teams.appendChild(awayBadge);

    meta.appendChild(label);
    meta.appendChild(teams);
    head.appendChild(meta);

    const inputWrap = document.createElement("div");
    inputWrap.className = "admin-score-row";

    const homeSelect = document.createElement("select");
    homeSelect.className = "admin-team-select";
    homeSelect.dataset.koMatchId = match.id;
    homeSelect.dataset.koField = "homeTeamId";
    buildTeamSelectOptions(homeSelect, teamOptions, resolvedHomeId);

    const homeInput = document.createElement("input");
    homeInput.type = "number";
    homeInput.min = "0";
    homeInput.step = "1";
    homeInput.placeholder = "Skor home";
    homeInput.className = "admin-score-input";
    homeInput.value = Number.isFinite(match.homeScore) ? match.homeScore : "";
    homeInput.dataset.koMatchId = match.id;
    homeInput.dataset.koField = "homeScore";

    const divider = document.createElement("span");
    divider.className = "admin-score-divider";
    divider.textContent = "-";

    const awayInput = document.createElement("input");
    awayInput.type = "number";
    awayInput.min = "0";
    awayInput.step = "1";
    awayInput.placeholder = "Skor away";
    awayInput.className = "admin-score-input";
    awayInput.value = Number.isFinite(match.awayScore) ? match.awayScore : "";
    awayInput.dataset.koMatchId = match.id;
    awayInput.dataset.koField = "awayScore";

    const awaySelect = document.createElement("select");
    awaySelect.className = "admin-team-select";
    awaySelect.dataset.koMatchId = match.id;
    awaySelect.dataset.koField = "awayTeamId";
    buildTeamSelectOptions(awaySelect, teamOptions, resolvedAwayId);

    const statusField = document.createElement("select");
    statusField.className = "admin-match-status";
    KNOCKOUT_STATUSES.forEach((status) => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      statusField.appendChild(option);
    });
    statusField.value = match.status || "scheduled";
    statusField.dataset.koMatchId = match.id;
    statusField.dataset.koField = "status";

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = match.date || "";
    dateInput.className = "admin-date-input";
    dateInput.dataset.koMatchId = match.id;
    dateInput.dataset.koField = "date";

    const timeInput = document.createElement("input");
    timeInput.type = "time";
    timeInput.value = match.time || "";
    timeInput.className = "admin-time-input";
    timeInput.dataset.koMatchId = match.id;
    timeInput.dataset.koField = "time";

    const syncScoreInputs = () => {
      const statusValue = statusField.value;
      const isEditable = statusValue === "live";
      const isLocked = statusValue === "finished";
      homeInput.disabled = !isEditable;
      awayInput.disabled = !isEditable;
      homeInput.readOnly = isLocked;
      awayInput.readOnly = isLocked;
    };
    syncScoreInputs();
    statusField.addEventListener("change", syncScoreInputs);

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "btn btn-primary";
    saveButton.textContent = "Simpan";

    saveButton.addEventListener("click", async () => {
      if (!ensureAdminAccess()) {
        return;
      }

      const statusValue = statusField.value;
      let homeScoreValue = null;
      let awayScoreValue = null;

      if (statusValue === "live" || statusValue === "finished") {
        homeScoreValue = Number.parseInt(homeInput.value, 10);
        awayScoreValue = Number.parseInt(awayInput.value, 10);

        if (!isValidScore(homeScoreValue) || !isValidScore(awayScoreValue)) {
          alert("Skor harus angka dan tidak negatif.");
          return;
        }
      }

      if (statusValue === "scheduled") {
        homeScoreValue = null;
        awayScoreValue = null;
      }

      const homeTeamId = homeSelect.value || null;
      const awayTeamId = awaySelect.value || null;

      if (homeTeamId && awayTeamId && homeTeamId === awayTeamId) {
        alert("Tim home dan away tidak boleh sama.");
        return;
      }

      try {
        const [{ doc, getDoc, setDoc }, { db }] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
          import("./firebase.js")
        ]);

        const docRef = doc(db, "knockoutMatches", "main");
        const snapshot = await getDoc(docRef);
        const data = snapshot.exists() ? snapshot.data() : {};
        const nextKnockout = {
          ...(data?.matches || {})
        };

        nextKnockout[match.id] = {
          id: match.id,
          label: match.label,
          homeTeamId,
          awayTeamId,
          status: statusValue,
          homeScore: homeScoreValue,
          awayScore: awayScoreValue,
          date: dateInput.value,
          time: timeInput.value
        };

        await setDoc(docRef, { matches: nextKnockout }, { merge: true });
        await loadKnockoutMatches();
        renderKnockoutAdmin();
      } catch (error) {
        console.log("Update knockout match error:", error);
      }
    });

    inputWrap.appendChild(homeSelect);
    inputWrap.appendChild(homeInput);
    inputWrap.appendChild(divider);
    inputWrap.appendChild(awayInput);
    inputWrap.appendChild(awaySelect);

    const actions = document.createElement("div");
    actions.className = "admin-match-actions";
    actions.appendChild(statusField);
    actions.appendChild(dateInput);
    actions.appendChild(timeInput);
    actions.appendChild(saveButton);

    card.appendChild(head);
    card.appendChild(inputWrap);
    card.appendChild(actions);

    knockoutAdminList.appendChild(card);
  });
};

const getTeamManagementData = () =>
  firestoreGroups && firestoreGroups.length > 0 ? firestoreGroups : getStandingsData();

const fillTeamInputs = (groupId) => {
  const data = getTeamManagementData();
  const group = data.find((item) => item.id === groupId);
  if (!group) {
    return;
  }

  const teams = normalizeFirestoreTeams(group.teams, group.id || groupId);
  teams.forEach((team, index) => {
    if (teamNameInputs[index]) {
      teamNameInputs[index].value = team.name;
    }
    if (teamLogoInputs[index]) {
      teamLogoInputs[index].value = team.logoUrl || "";
    }
    if (teamLogoFileInputs[index]) {
      teamLogoFileInputs[index].value = "";
    }
  });
};

const handleLogoFileChange = (index) => {
  const fileInput = teamLogoFileInputs[index];
  const logoInput = teamLogoInputs[index];
  if (!fileInput || !logoInput) {
    return;
  }

  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    return;
  }

  if (teamLogoObjectUrls[index]) {
    URL.revokeObjectURL(teamLogoObjectUrls[index]);
  }

  const objectUrl = URL.createObjectURL(file);
  teamLogoObjectUrls[index] = objectUrl;
  logoInput.value = objectUrl;
};

const initTeamLogoFileInputs = () => {
  teamLogoFileInputs.forEach((input, index) => {
    if (!input) {
      return;
    }
    input.addEventListener("change", () => handleLogoFileChange(index));
  });
};

const handleTeamSubmit = async (event) => {
  event.preventDefault();
  if (!ensureAdminAccess()) {
    return;
  }
  clearTeamStatus();

  const groupId = teamGroupSelect.value;
  const names = teamNameInputs.map((input) => input.value.trim());
  const logos = teamLogoInputs.map((input) => (input ? input.value.trim() : ""));
  const hasEmpty = names.some((name) => !name);
  if (hasEmpty) {
    setTeamStatus("Nama tim tidak boleh kosong.", "error");
    return;
  }

  const uniqueNames = new Set(names.map((name) => name.toLowerCase()));
  if (uniqueNames.size !== names.length) {
    setTeamStatus("Nama tim tidak boleh duplikat dalam grup.", "error");
    return;
  }

  const data = getTeamManagementData();
  const group = data.find((item) => item.id === groupId);
  if (!group) {
    setTeamStatus("Grup tidak ditemukan.", "error");
    return;
  }

  const updatedTeams = normalizeFirestoreTeams(group.teams, groupId).map((team, index) => ({
    ...team,
    name: names[index] || team.name,
    logoUrl: logos[index] || ""
  }));

  if (firestoreGroups && firestoreGroups.length > 0) {
    const nextGroups = firestoreGroups.map((item) =>
      item.id === groupId
        ? {
            ...item,
            teams: updatedTeams
          }
        : item
    );

    try {
      const [{ doc, setDoc }, { db }] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
        import("./firebase.js")
      ]);

      await setDoc(doc(db, "tournament", "main"), { groups: nextGroups }, { merge: true });
      firestoreGroups = nextGroups;
      buildFirestoreGroupOptions();
      updateFirestoreTeamOptions();
      renderFirestoreMatches();
      setTeamStatus("Tim & logo berhasil diperbarui.", "success");
    } catch (error) {
      console.log("Update team logos error:", error);
      setTeamStatus("Gagal menyimpan logo tim.", "error");
    }
    return;
  }

  group.teams = updatedTeams;
  saveStandingsData(data);
  setTeamStatus("Tim & logo berhasil diperbarui.", "success");
  updateTeamOptions(data);
};

const resetData = () => {
  if (!ensureAdminAccess()) {
    return;
  }
  const confirmed = window.confirm("Yakin ingin mereset semua data klasemen?");
  if (!confirmed) {
    return;
  }

  resetDataButton.disabled = true;
  resetStandingsData();
  resetForm();
  setStatus("Data klasemen berhasil direset.", "success");
  statusMessage.classList.add("status-pulse");

  window.setTimeout(() => {
    resetDataButton.disabled = false;
  }, 2500);
};

const handleResetFirestoreStandings = async () => {
  try {
    const module = await import("./app.js");
    if (module?.resetStandingsFromGroups) {
      await module.resetStandingsFromGroups();
    }
  } catch (error) {
    console.log("Reset standings error:", error);
  }
};

const handleResetKlasemen = async () => {
  if (!ensureAdminAccess()) {
    return;
  }

  const confirmed = window.confirm("Yakin reset klasemen?");
  if (!confirmed) {
    return;
  }

  try {
    const module = await import("./app.js");
    if (module?.rebuildStandingsFromMatches) {
      await module.rebuildStandingsFromMatches();
    }
    await loadFirestoreGroups();
  } catch (error) {
    console.log("Reset klasemen error:", error);
  }
};

const handleSubmit = (event) => {
  event.preventDefault();
  if (!ensureAdminAccess()) {
    return;
  }
  clearStatus();

  const data = getStandingsData();
  const group = getSelectedGroup(data);
  if (!group) {
    setStatus("Grup tidak ditemukan.", "error");
    return;
  }

  const homeTeamId = teamHomeSelect.value;
  const awayTeamId = teamAwaySelect.value;
  const homeGoals = Number.parseInt(scoreHomeInput.value, 10);
  const awayGoals = Number.parseInt(scoreAwayInput.value, 10);

  if (homeTeamId === awayTeamId) {
    setStatus("Tim 1 dan Tim 2 tidak boleh sama.", "error");
    return;
  }

  if (!isValidScore(homeGoals) || !isValidScore(awayGoals)) {
    setStatus("Skor harus angka bulat dan tidak negatif.", "error");
    return;
  }

  if (!Array.isArray(group.matches)) {
    group.matches = [];
  }

  group.matches.push({
    homeId: homeTeamId,
    awayId: awayTeamId,
    homeGoals,
    awayGoals
  });

  saveStandingsData(data);
  setStatus("Skor tersimpan. Klasemen akan terupdate.", "success");
  scoreHomeInput.value = "";
  scoreAwayInput.value = "";
};

const setFirestoreMatchStatus = (message, type) => {
  if (!firestoreMatchStatus) {
    return;
  }

  firestoreMatchStatus.textContent = message;
  firestoreMatchStatus.classList.remove("status-success", "status-error");
  firestoreMatchStatus.classList.add(type === "error" ? "status-error" : "status-success");
  firestoreMatchStatus.classList.add("status-pulse");
};

const handleFirestoreMatchSubmit = async (event) => {
  event.preventDefault();
  if (!ensureAdminAccess()) {
    return;
  }

  if (
    !firestoreGroupSelect ||
    !firestoreHomeSelect ||
    !firestoreAwaySelect ||
    !firestoreDateInput ||
    !firestoreTimeInput
  ) {
    return;
  }

  if (firestoreHomeSelect.value === firestoreAwaySelect.value) {
    setFirestoreMatchStatus("Tim home dan away tidak boleh sama.", "error");
    return;
  }

  const group = firestoreGroups.find((item) => item.id === firestoreGroupSelect.value);
  if (!group) {
    setFirestoreMatchStatus("Grup tidak ditemukan.", "error");
    return;
  }

  const teams = normalizeFirestoreTeams(group.teams, group.id).map((team) => team.id);
  if (!teams.includes(firestoreHomeSelect.value) || !teams.includes(firestoreAwaySelect.value)) {
    setFirestoreMatchStatus("Tim harus berasal dari grup yang sama.", "error");
    return;
  }

  const match = {
    id: `MATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    group: group.id,
    homeTeamId: firestoreHomeSelect.value,
    awayTeamId: firestoreAwaySelect.value,
    homeScore: null,
    awayScore: null,
    date: firestoreDateInput.value,
    time: firestoreTimeInput.value,
    status: "scheduled"
  };

  try {
    const [{ doc, getDoc, setDoc }, { db }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"),
      import("./firebase.js")
    ]);

    const docRef = doc(db, "tournament", "main");
    const snapshot = await getDoc(docRef);
    const data = snapshot.exists() ? snapshot.data() : {};
    const existingMatches = Array.isArray(data?.matches) ? data.matches : [];
    const nextMatches = [...existingMatches, match];

    await setDoc(docRef, { matches: nextMatches }, { merge: true });
    setFirestoreMatchStatus("Jadwal berhasil disimpan ke Firestore.", "success");
    firestoreDateInput.value = "";
    firestoreTimeInput.value = "";
    await loadFirestoreGroups();
  } catch (error) {
    console.log("Save Firestore match error:", error);
    setFirestoreMatchStatus("Gagal menyimpan jadwal.", "error");
  }
};

const initAdmin = () => {
  const data = getStandingsData();
  const groupLabels = data.map((group) => ({ id: group.id, name: group.name }));

  groupSelect.innerHTML = "";
  groupLabels.forEach((group) => {
    const option = document.createElement("option");
    option.value = group.id;
    option.textContent = group.name;
    groupSelect.appendChild(option);
  });

  updateTeamOptions(data);
};

document.addEventListener("DOMContentLoaded", () => {
  setAdminUIState(isAdmin);
  initTeamLogoFileInputs();

  if (adminLoginForm && adminPasswordInput && adminLoginStatus) {
    adminLoginForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const value = adminPasswordInput.value.trim();
      const storedPassword = window.ADMIN_PASSWORD;
      if (typeof storedPassword !== "undefined" && value === storedPassword) {
        if (typeof setAdminLoggedIn === "function") {
          setAdminLoggedIn();
        }
        if (typeof resetAdminAttempts === "function") {
          resetAdminAttempts();
        }
        adminPasswordInput.value = "";
        adminLoginStatus.textContent = "";
        adminLoginStatus.classList.remove("status-error");
        setAdminUIState(true);
        loadFirestoreGroups();
        return;
      }

      if (typeof recordAdminFailedAttempt === "function") {
        recordAdminFailedAttempt();
      }
      adminLoginStatus.textContent = "Password salah";
      adminLoginStatus.classList.add("status-error");
    });
  }

  if (teamGroupSelect) {
    fillTeamInputs(teamGroupSelect.value);
  }

  if (isAdmin) {
    loadFirestoreGroups();
  }

  setActiveMatchStatus(activeMatchStatus);

  if (firestoreGroupSelect) {
    firestoreGroupSelect.addEventListener("change", (event) => {
      setSelectedGroup(event.target.value);
      updateFirestoreTeamOptions();
      renderFirestoreMatches();
    });
  }
  if (firestoreGroupFilter) {
    firestoreGroupFilter.addEventListener("change", (event) => {
      setSelectedGroup(event.target.value);
      renderFirestoreMatches();
    });
  }
  if (firestoreHomeSelect && firestoreAwaySelect) {
    firestoreHomeSelect.addEventListener("change", () => {
      if (firestoreHomeSelect.value === firestoreAwaySelect.value) {
        const options = Array.from(firestoreAwaySelect.options).map((option) => option.value);
        const fallback = options.find((value) => value !== firestoreHomeSelect.value);
        if (fallback) {
          firestoreAwaySelect.value = fallback;
        }
      }
    });
    firestoreAwaySelect.addEventListener("change", () => {
      if (firestoreHomeSelect.value === firestoreAwaySelect.value) {
        const options = Array.from(firestoreHomeSelect.options).map((option) => option.value);
        const fallback = options.find((value) => value !== firestoreAwaySelect.value);
        if (fallback) {
          firestoreHomeSelect.value = fallback;
        }
      }
    });
  }
  if (firestoreMatchForm) {
    firestoreMatchForm.addEventListener("submit", handleFirestoreMatchSubmit);
  }
  if (knockoutSaveAllButton) {
    knockoutSaveAllButton.addEventListener("click", handleKnockoutSaveAll);
  }
  if (firestoreStatusTabs) {
    firestoreStatusTabs.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-status]");
      if (!button) {
        return;
      }

      const statusValue = button.getAttribute("data-status");
      setActiveMatchStatus(statusValue);
      renderFirestoreMatches();
    });
  }
  if (teamGroupSelect) {
    teamGroupSelect.addEventListener("change", () => {
      fillTeamInputs(teamGroupSelect.value);
      clearTeamStatus();
    });
  }
  if (teamForm) {
    teamForm.addEventListener("submit", handleTeamSubmit);
  }
  if (adminLogoutButton) {
    adminLogoutButton.addEventListener("click", () => {
      if (typeof clearAdminLoggedIn === "function") {
        clearAdminLoggedIn();
      }
      setAdminUIState(false);
    });
  }
});
