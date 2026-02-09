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
const teamForm = document.getElementById("teamForm");
const teamGroupSelect = document.getElementById("teamGroupSelect");
const teamNameInputs = [
  document.getElementById("teamName1"),
  document.getElementById("teamName2"),
  document.getElementById("teamName3"),
  document.getElementById("teamName4")
];
const teamStatusMessage = document.getElementById("teamStatusMessage");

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

const isValidScore = (value) => Number.isInteger(value) && value >= 0;

const GROUP_ORDER = ["A", "B", "C", "D"];
const MATCH_STATUSES = ["scheduled", "live", "finished"];

let firestoreGroups = [];
let firestoreMatches = [];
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
        name: team
      };
    }

    const fallbackId = `${groupId}${index + 1}`;
    return {
      id: team.id || team.teamId || team.name || fallbackId,
      name: team.name || team.label || team.id || fallbackId
    };
  });

const updateGroupsMatches = (groupsData, match) => {
  if (!match || !match.group) {
    return groupsData;
  }

  const buildEntry = () => ({
    id: match.id,
    home: match.home,
    away: match.away,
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
      if (item.home === match.home && item.away === match.away) {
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
        value: team.name,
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
    const [{ doc, getDoc }, { db }] = await Promise.all([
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
      return;
    }

    const data = snapshot.data();
    firestoreGroups = coerceGroupsArray(data?.groups) || [];
    firestoreMatches = Array.isArray(data?.matches) ? data.matches : [];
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
  } catch (error) {
    console.log("Load Firestore groups error:", error);
  }
};

const isValidNonNegativeScore = (value) =>
  Number.isInteger(value) && value >= 0;

const renderFirestoreMatches = () => {
  if (!firestoreScoreList) {
    return;
  }

  firestoreScoreList.innerHTML = "";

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

    const teams = document.createElement("span");
    teams.className = "admin-team-label";
    teams.textContent = `${match.home} vs ${match.away}`;

    const time = document.createElement("span");
    time.className = "match-score";
    time.textContent = `${match.date} | ${match.time}`;

    const statusPill = document.createElement("span");
    statusPill.className = "admin-match-status";
    statusPill.textContent = match.status || "scheduled";

    meta.appendChild(teams);
    meta.appendChild(time);
    meta.appendChild(statusPill);

    const inputWrap = document.createElement("div");
    inputWrap.className = "admin-score-row";

    const homeLabel = document.createElement("span");
    homeLabel.className = "admin-team-label";
    homeLabel.textContent = match.home;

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

    const awayLabel = document.createElement("span");
    awayLabel.className = "admin-team-label";
    awayLabel.textContent = match.away;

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

    inputWrap.appendChild(homeLabel);
    inputWrap.appendChild(homeInput);
    inputWrap.appendChild(divider);
    inputWrap.appendChild(awayInput);
    inputWrap.appendChild(awayLabel);

    const actions = document.createElement("div");
    actions.className = "admin-match-actions";
    actions.appendChild(statusField);
    actions.appendChild(dateInput);
    actions.appendChild(timeInput);
    actions.appendChild(saveButton);
    actions.appendChild(deleteButton);

    head.appendChild(meta);
    item.appendChild(head);
    item.appendChild(inputWrap);
    item.appendChild(actions);

    firestoreScoreList.appendChild(item);
  });
};

const fillTeamInputs = (groupId) => {
  const data = getStandingsData();
  const group = data.find((item) => item.id === groupId);
  if (!group) {
    return;
  }

  group.teams.forEach((team, index) => {
    if (teamNameInputs[index]) {
      teamNameInputs[index].value = team.name;
    }
  });
};

const handleTeamSubmit = (event) => {
  event.preventDefault();
  if (!ensureAdminAccess()) {
    return;
  }
  clearTeamStatus();

  const groupId = teamGroupSelect.value;
  const names = teamNameInputs.map((input) => input.value.trim());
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

  const data = getStandingsData();
  const group = data.find((item) => item.id === groupId);
  if (!group) {
    setTeamStatus("Grup tidak ditemukan.", "error");
    return;
  }

  group.teams = group.teams.map((team, index) => ({
    ...team,
    name: names[index] || team.name
  }));

  saveStandingsData(data);
  setTeamStatus("Nama tim berhasil diperbarui.", "success");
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

  const teams = normalizeFirestoreTeams(group.teams, group.id).map((team) => team.name);
  if (!teams.includes(firestoreHomeSelect.value) || !teams.includes(firestoreAwaySelect.value)) {
    setFirestoreMatchStatus("Tim harus berasal dari grup yang sama.", "error");
    return;
  }

  const match = {
    id: `MATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    group: group.id,
    home: firestoreHomeSelect.value,
    away: firestoreAwaySelect.value,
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
