#!/bin/sh

if ! getent passwd harmion > /dev/null 2>&1; then
    printf "Creating default Harmion service user (harmion)\n"
    useradd --home-dir /var/lib/harmion --create-home --system --user-group harmion
fi
