export async function getEventTypes() {
    const res = await fetch('/api/users/events/getTypes', {
        credentials: 'include'
    })

    const data = await res.json();

    if (res.ok) {
        if (data.length === 0) {
            console.log("no event types yet")
        }
        return data
    } else {
        return data.error
    }
}

export async function createEventType(typeName) {
    const payload = {
        typeName: typeName
    }
    const res = await fetch('/api/users/events/createType', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
    })

    const data = await res.json();

    if (res.ok) {
        return data
    } else {
        return data.error
    }
}

export async function renameEventType(typeId, typeName) {
    const payload = {
        typeName: typeName
    }

    const res = await fetch(`/api/users/${typeId}/events/renameType`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json'},
        credentials: 'include',
        body: JSON.stringify(payload)
    })

    const data = await res.json();

    if (res.ok) {
        return data
    } else {
        return data.error
    }
}

export async function deleteEventType(typeId) {
    const res = await fetch(`/api/users/${typeId}/events/deleteType`, {
        method: 'DELETE',
        credentials: 'include'
    })

    const data = await res.json();

    if (!res.ok) {
        return data.error
    }
}