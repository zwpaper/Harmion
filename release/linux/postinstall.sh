#!/bin/sh

# It is possible for a user to delete the configuration file in such a way that
# the package manager (in particular, deb) thinks that the file exists, while it is 
# no longer on disk. Specifically, doing a `rm /etc/harmion/harmion.toml`
# without something like `apt purge harmion` will result in the system believing that
# the file still exists. In this case, during install it will NOT extract the configuration 
# file (as to not override it). Since `harmion service install` depends on this file existing,
# we will create it with the defaults anyway.
if [ ! -f /etc/harmion/harmion.toml ]; then
    printf "No harmion.toml detected, creating in postinstall\n"
    printf "DataFolder = \"/var/lib/harmion\"\n" > /etc/harmion/harmion.toml
    printf "MusicFolder = \"/opt/harmion/music\"\n" >> /etc/harmion/harmion.toml
fi

postinstall_flag="/var/lib/harmion/.installed"

if [ ! -f "$postinstall_flag" ]; then
    # The primary reason why this would fail is if the service was already installed AND
    # someone manually removed the .installed flag. In this case, ignore the error
    harmion service install --user harmion --working-directory /var/lib/harmion --configfile /etc/harmion/harmion.toml || :
    # Any `harmion` command will make a cache. Make sure that this is properly owned by the Harmion service user
    # and not by root
    chown harmion:harmion /var/lib/harmion/cache
    touch "$postinstall_flag"
else
    harmion service stop --configfile /etc/harmion/harmion.toml && harmion service start --configfile /etc/harmion/harmion.toml
fi
