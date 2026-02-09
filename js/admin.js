if (typeof requireAdminAccess === "function") {
  requireAdminAccess();
}

const adminLogoutButton = document.getElementById("adminLogout");
const groupSelect = document.getElementById("groupSelect");
const teamHomeSelect = document.getElementById("teamHome");
const teamAwaySelect = document.getElementById("teamAway");
const scoreHomeInput = document.getElementById("scoreHome");
const scoreAwayInput = document.getElementById("scoreAway");
const statusMessage = document.getElementById("statusMessage");
const matchForm = document.getElementById("matchForm");
const resetFormButton = document.getElementById("resetForm");
const resetDataButton = document.getElementById("resetData");
const scheduleForm = document.getElementById("scheduleForm");
const scheduleGroup = document.getElementById("scheduleGroup");
const scheduleTeam1 = document.getElementById("scheduleTeam1");
const scheduleTeam2 = document.getElementById("scheduleTeam2");
const scheduleDate = document.getElementById("scheduleDate");
const scheduleTime = document.getElementById("scheduleTime");
const scheduleScore1 = document.getElementById("scheduleScore1");
const scheduleScore2 = document.getElementById("scheduleScore2");
const scheduleStatus = document.getElementById("scheduleStatus");
const scheduleStatusMessage = document.getElementById("scheduleStatusMessage");
const scheduleSelect = document.getElementById("scheduleSelect");
const scheduleDeleteButton = document.getElementById("scheduleDelete");
const teamForm = document.getElementById("teamForm");
const teamGroupSelect = document.getElementById("teamGroupSelect");
const teamNameInputs = [
  document.getElementById("teamName1"),
  document.getElementById("teamName2"),
  document.getElementById("teamName3"),
  document.getElementById("teamName4")
];
const teamStatusMessage = document.getElementById("teamStatusMessage");

const clearStatus = () => {
  statusMessage.textContent = "";
  statusMessage.classList.remove("status-success", "status-error");
  statusMessage.classList.remove("status-pulse");
};

const clearScheduleStatus = () => {
  if (!scheduleStatusMessage) {
    return;
  }
  scheduleStatusMessage.textContent = "";
  scheduleStatusMessage.classList.remove("status-success", "status-error");
  scheduleStatusMessage.classList.remove("status-pulse");
};

const clearTeamStatus = () => {
  if (!teamStatusMessage) {
    return;
  }
  teamStatusMessage.textContent = "";
  teamStatusMessage.classList.remove("status-success", "status-error");
  teamStatusMessage.classList.remove("status-pulse");
};

const setStatus = (message, type) => {
  statusMessage.textContent = message;
  statusMessage.classList.remove("status-success", "status-error");
  statusMessage.classList.add(type === "error" ? "status-error" : "status-success");
};

const setScheduleStatus = (message, type) => {
  if (!scheduleStatusMessage) {
    return;
  }
  scheduleStatusMessage.textContent = message;
  scheduleStatusMessage.classList.remove("status-success", "status-error");
  scheduleStatusMessage.classList.add(type === "error" ? "status-error" : "status-success");
  scheduleStatusMessage.classList.add("status-pulse");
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

const getSelectedGroup = (data) => data.find((group) => group.id === groupSelect.value);

const getTeamsByGroup = (groupId) => {
  const data = getStandingsData();
  const group = data.find((item) => item.id === groupId);
  return group ? group.teams : [];
};

const updateTeamOptions = (data) => {
  const group = getSelectedGroup(data);
  if (!group) {
    return;
  }

  const teamOptions = group.teams.map((team) => ({ value: team.id, label: team.name }));
  buildOptions(teamHomeSelect, teamOptions);
  buildOptions(teamAwaySelect, teamOptions);

  if (teamOptions.length > 1) {
    teamAwaySelect.value = teamOptions[1].value;
  }
};

const ensureDifferentTeams = () => {
  if (teamHomeSelect.value !== teamAwaySelect.value) {
    return;
  }

  const options = Array.from(teamAwaySelect.options).map((option) => option.value);
  const fallback = options.find((value) => value !== teamHomeSelect.value);
  if (fallback) {
    teamAwaySelect.value = fallback;
  }
};

const resetForm = () => {
  const data = getStandingsData();
  groupSelect.value = data[0]?.id || "";
  updateTeamOptions(data);
  scoreHomeInput.value = "";
  scoreAwayInput.value = "";
  clearStatus();
};

const isValidScore = (value) => Number.isInteger(value) && value >= 0;

let scheduleState = [];

const NEW_MATCH_VALUE = "new";

const createScheduleId = () => `SCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const buildScheduleTeamOptions = () => {
  const teamOptions = getTeamsByGroup(scheduleGroup.value).map((team) => ({
    value: team.id,
    label: team.name
  }));
  buildOptions(scheduleTeam1, teamOptions);
  buildOptions(scheduleTeam2, teamOptions);

  if (teamOptions.length > 1) {
    scheduleTeam2.value = teamOptions[1].value;
  }
};

const buildScheduleLabel = (match, teamLookup) => {
  const team1Name = teamLookup.get(match.team1Id) || "TBD";
  const team2Name = teamLookup.get(match.team2Id) || "TBD";
  return `${team1Name} vs ${team2Name} | Grup ${match.group} | ${match.date} ${match.time}`;
};

const renderScheduleOptions = () => {
  if (!scheduleSelect) {
    return;
  }

  const teamLookup = new Map();
  getStandingsData().forEach((group) => {
    group.teams.forEach((team) => {
      teamLookup.set(team.id, team.name);
    });
  });

  scheduleSelect.innerHTML = "";

  const newOption = document.createElement("option");
  newOption.value = NEW_MATCH_VALUE;
  newOption.textContent = "Buat Jadwal Baru";
  scheduleSelect.appendChild(newOption);

  scheduleState.forEach((match) => {
    const option = document.createElement("option");
    option.value = match.id;
    option.textContent = buildScheduleLabel(match, teamLookup);
    scheduleSelect.appendChild(option);
  });
};

const resetScheduleForm = () => {
  scheduleGroup.value = "A";
  buildScheduleTeamOptions();
  scheduleDate.value = "";
  scheduleTime.value = "";
  scheduleScore1.value = "";
  scheduleScore2.value = "";
  scheduleStatus.value = "upcoming";
};

const getScheduleMatchById = (matchId) =>
  scheduleState.find((match) => match.id === matchId);

const fillScheduleForm = (match) => {
  if (!match) {
    resetScheduleForm();
    return;
  }

  scheduleGroup.value = match.group;
  buildScheduleTeamOptions();
  scheduleTeam1.value = match.team1Id;
  scheduleTeam2.value = match.team2Id;
  scheduleDate.value = match.date;
  scheduleTime.value = match.time;
  scheduleScore1.value = match.score1 ?? "";
  scheduleScore2.value = match.score2 ?? "";
  scheduleStatus.value = match.status;
};

const ensureDifferentScheduleTeams = () => {
  if (scheduleTeam1.value !== scheduleTeam2.value) {
    return;
  }

  const options = Array.from(scheduleTeam2.options).map((option) => option.value);
  const fallback = options.find((value) => value !== scheduleTeam1.value);
  if (fallback) {
    scheduleTeam2.value = fallback;
  }
};

const updateMatch = (matchId, updatedData) => {
  const existingIndex = scheduleState.findIndex((match) => match.id === matchId);
  if (existingIndex === -1) {
    scheduleState.push({ id: matchId, ...updatedData });
  } else {
    scheduleState[existingIndex] = {
      ...scheduleState[existingIndex],
      ...updatedData
    };
  }

  saveScheduleToStorage(scheduleState);
};

const deleteMatch = (matchId) => {
  scheduleState = scheduleState.filter((match) => match.id !== matchId);
  saveScheduleToStorage(scheduleState);
};

const handleScheduleSubmit = (event) => {
  event.preventDefault();
  clearScheduleStatus();

  if (scheduleTeam1.value === scheduleTeam2.value) {
    setScheduleStatus("Team 1 dan Team 2 tidak boleh sama.", "error");
    return;
  }

  const groupTeams = getTeamsByGroup(scheduleGroup.value).map((team) => team.id);
  if (!groupTeams.includes(scheduleTeam1.value) || !groupTeams.includes(scheduleTeam2.value)) {
    setScheduleStatus("Team harus berasal dari grup yang sama.", "error");
    return;
  }

  const score1Value = scheduleScore1.value === "" ? null : Number.parseInt(scheduleScore1.value, 10);
  const score2Value = scheduleScore2.value === "" ? null : Number.parseInt(scheduleScore2.value, 10);
  const hasScore = isValidScore(score1Value) && isValidScore(score2Value);
  const statusValue = hasScore ? "finished" : scheduleStatus.value;

  if (statusValue === "finished" && !hasScore) {
    setScheduleStatus("Skor wajib diisi jika status finished.", "error");
    return;
  }

  const selectedId = scheduleSelect ? scheduleSelect.value : NEW_MATCH_VALUE;
  const matchId = selectedId === NEW_MATCH_VALUE ? createScheduleId() : selectedId;

  updateMatch(matchId, {
    group: scheduleGroup.value,
    team1Id: scheduleTeam1.value,
    team2Id: scheduleTeam2.value,
    date: scheduleDate.value,
    time: scheduleTime.value,
    status: statusValue,
    score1: statusValue === "finished" ? score1Value : null,
    score2: statusValue === "finished" ? score2Value : null
  });

  scheduleState = loadScheduleFromStorage();
  renderScheduleOptions();
  if (scheduleSelect) {
    scheduleSelect.value = matchId;
  }
  scheduleStatus.value = statusValue;
  setScheduleStatus("Jadwal berhasil disimpan.", "success");
};

const handleScheduleSelect = () => {
  clearScheduleStatus();
  if (!scheduleSelect) {
    return;
  }

  const selectedId = scheduleSelect.value;
  if (selectedId === NEW_MATCH_VALUE) {
    resetScheduleForm();
    if (scheduleDeleteButton) {
      scheduleDeleteButton.disabled = true;
    }
    return;
  }

  const match = getScheduleMatchById(selectedId);
  fillScheduleForm(match);
  if (scheduleDeleteButton) {
    scheduleDeleteButton.disabled = false;
  }
};

const handleScheduleDelete = () => {
  if (!scheduleSelect) {
    return;
  }

  const selectedId = scheduleSelect.value;
  if (selectedId === NEW_MATCH_VALUE) {
    return;
  }

  const confirmed = window.confirm("Hapus jadwal pertandingan ini?");
  if (!confirmed) {
    return;
  }

  deleteMatch(selectedId);
  scheduleState = loadScheduleFromStorage();
  renderScheduleOptions();
  scheduleSelect.value = NEW_MATCH_VALUE;
  resetScheduleForm();
  if (scheduleDeleteButton) {
    scheduleDeleteButton.disabled = true;
  }
  setScheduleStatus("Jadwal berhasil dihapus.", "success");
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
  buildScheduleTeamOptions();
  renderScheduleOptions();
};

const resetData = () => {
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

const handleSubmit = (event) => {
  event.preventDefault();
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
  initAdmin();
  scheduleState = typeof loadScheduleFromStorage === "function" ? loadScheduleFromStorage() : [];
  buildScheduleTeamOptions();
  renderScheduleOptions();
  if (scheduleSelect) {
    scheduleSelect.value = NEW_MATCH_VALUE;
  }
  resetScheduleForm();
  if (scheduleDeleteButton) {
    scheduleDeleteButton.disabled = true;
  }
  if (teamGroupSelect) {
    fillTeamInputs(teamGroupSelect.value);
  }

  groupSelect.addEventListener("change", () => {
    const data = getStandingsData();
    updateTeamOptions(data);
    clearStatus();
  });

  teamHomeSelect.addEventListener("change", ensureDifferentTeams);
  teamAwaySelect.addEventListener("change", ensureDifferentTeams);

  matchForm.addEventListener("submit", handleSubmit);
  resetFormButton.addEventListener("click", resetForm);
  resetDataButton.addEventListener("click", resetData);
  scheduleGroup.addEventListener("change", () => {
    buildScheduleTeamOptions();
    clearScheduleStatus();
  });
  scheduleTeam1.addEventListener("change", ensureDifferentScheduleTeams);
  scheduleTeam2.addEventListener("change", ensureDifferentScheduleTeams);
  scheduleForm.addEventListener("submit", handleScheduleSubmit);
  if (scheduleSelect) {
    scheduleSelect.addEventListener("change", handleScheduleSelect);
  }
  if (scheduleDeleteButton) {
    scheduleDeleteButton.addEventListener("click", handleScheduleDelete);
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
      clearAdminLoggedIn();
      window.location.href = "index.html";
    });
  }
});
