const tableColumns = ["Pos", "Tim", "M", "W", "D", "L", "GF", "GA", "GD", "Poin"];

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
  const standings = computeGroupStandings(group);
  table.appendChild(buildTableHeader());
  table.appendChild(buildTableBody(standings));
  tableWrap.appendChild(table);

  card.appendChild(header);
  card.appendChild(tableWrap);

  return card;
};

const renderStandings = (groups) => {
  const container = document.getElementById("groupGrid");
  if (!container) {
    return;
  }

  container.innerHTML = "";
  groups.forEach((group) => {
    container.appendChild(renderGroupCard(group));
  });
};

const buildTeamLookup = (groups) => {
  const lookup = new Map();
  groups.forEach((group) => {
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

  const team1Name = teamLookup.get(match.team1Id) || "TBD";
  const team2Name = teamLookup.get(match.team2Id) || "TBD";

  groupPill.textContent = `Grup ${match.group}`;
  teams.textContent = `${team1Name} vs ${team2Name}`;

  if (match.status === "finished") {
    score.textContent = `${match.score1} : ${match.score2}`;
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
  const upcoming = sorted.filter((match) => match.status === "upcoming");
  const finished = sorted.filter((match) => match.status === "finished");

  renderScheduleList(upcoming, "upcomingList", teamLookup);
  renderScheduleList(finished, "finishedList", teamLookup);
};

const refreshSchedule = () => {
  if (typeof loadScheduleFromStorage !== "function") {
    return;
  }
  const teamLookup = buildTeamLookup(getStandingsData());
  renderSchedule(loadScheduleFromStorage(), teamLookup);
};

const refreshStandings = () => {
  const data = getStandingsData();
  renderStandings(data);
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

document.addEventListener("DOMContentLoaded", () => {
  refreshStandings();
  if (typeof scheduleData !== "undefined") {
    const teamLookup = buildTeamLookup(getStandingsData());
    renderSchedule(scheduleData, teamLookup);
  }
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
