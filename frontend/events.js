import { showMessageBox, showCurrentPage, setCurrentPage,  resetCreateEventsPage } from "./index"

const addEventPageMessageBox = document.getElementById("addEventPageMessageBox");
const addEventBackBtn = document.getElementById("addEventBackBtn");

export async function getEvents() {
    const res = await fetch('/api/users/events/getEvents', {
        credentials: 'include'
    })

    const data = await res.json();

    if (res.ok) {
        return data
    } else {
        return data.error
    }
}

export async function getEvent(eventId) {
    const res = await fetch(`/api/users/${eventId}/events/getEvent`, {
        credentials: 'include'
    })

    const data = await res.json();

    if (res.ok) {
        return data
    } else {
        return data.error
    }
}

export async function createEvent(title, startTime, endTime, colour, extendedProps) {
    const payload = {
        title: title,
        startTime: startTime,
        endTime: endTime,
        colour: colour,
        extendedProps: extendedProps
    }
    
    const res = await fetch('/api/users/events/createEvent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
    })

    const data = await res.json()

    if (res.ok) {
        resetCreateEventsPage();
        addEventBackBtn.classList.add("Hide")
        showMessageBox(addEventPageMessageBox, "added event successfully, going back to schedule page...");
        setCurrentPage("schedulePage");
        setTimeout(async () => await showCurrentPage(), 1000);
        return data
    } else {
        showMessageBox(addEventPageMessageBox, "something went wrong");
        return data.error
    }
}

export async function updateEvent(eventId, title, start, end, colour, extendedProps) {
    const payload = {
        title: title,
        start: start,
        end: end,
        colour: colour,
        extendedProps: extendedProps
    }

    const res = await fetch(`/api/users/${eventId}/events/updateEvent`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
    })

    const data = await res.json()

    if (res.ok) {
        return data
    } else {
        return data.error
    }
}

export async function deleteEvent(eventId) {
    const res = await fetch(`/api/users/${eventId}/events/deleteEvent`, {
        method: 'DELETE',
        credentials: 'include'
    })

    const data = await res.json();

    if (!res.ok) {
        return data.error
    }
}