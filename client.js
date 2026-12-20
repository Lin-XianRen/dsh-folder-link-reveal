window.__ModuleLoader__.load({
  id: '@local/folder-link-reveal',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'folder-link-reveal'
    const MESSAGES = {
      zh: {
        'menu.revealFolder': '打开所在文件夹并选中',
        'action.revealFailed': '无法打开所在文件夹，请重试',
      },
      en: {
        'menu.revealFolder': 'Open parent folder and select',
        'action.revealFailed': 'Couldn’t open the parent folder. Please try again.',
      },
    }

    function FolderIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 14,
          height: 14,
          fill: 'none',
          'aria-hidden': true,
        },
        h('path', {
          d: 'M3.5 7.25A1.75 1.75 0 0 1 5.25 5.5h4.1c.46 0 .9.18 1.23.51l1.42 1.42c.14.14.32.22.52.22h6.23a1.75 1.75 0 0 1 1.75 1.75v8.35a1.75 1.75 0 0 1-1.75 1.75H5.25A1.75 1.75 0 0 1 3.5 17.75V7.25Z',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M11 14.5h4.5m0 0-2-2m2 2-2 2',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    function isAbsoluteWorkspacePath(path) {
      return path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path) || path.startsWith('\\\\')
    }

    // Mirrors dsh-util-workspace-path's resolveWorkspacePath, without importing Client packages.
    function resolveWorkspacePath(cwd, path) {
      if (isAbsoluteWorkspacePath(path)) return path
      if (cwd === undefined || cwd === '') return path
      const separator = cwd.includes('\\') ? '\\' : '/'
      const base = cwd.replace(/[/\\]+$/, '')
      const relative = path.replace(/^(?:\.?[/\\])+/, '')
      return `${base}${separator}${relative}`
    }

    function normalizeLegacyDrivePath(path) {
      // Turn /F:/dir and /F:\dir into F:/dir and F:\dir. Leave POSIX and UNC paths alone.
      return path.replace(/^\/+([A-Za-z]:(?:[\\/]|$))/, '$1')
    }

    function readSessionDirectory(ctx, sessionId) {
      try {
        const live = ctx.sessions.binding?.(sessionId)?.session?.projections
          ?.faceOf?.('workingDirectory')?.getSnapshot?.()
        if (typeof live === 'string' && live.length > 0) return live
      } catch {}
      try {
        const state = ctx.sessions.list.getSnapshot()
        const projected = state?.projectionsBySession?.[sessionId]?.values?.workingDirectory
        if (typeof projected === 'string' && projected.length > 0) return projected
        const row = state?.byId?.[sessionId]
        const legacy = row?.projectionValues?.workingDirectory
        if (typeof legacy === 'string' && legacy.length > 0) return legacy
        if (typeof row?.cwd === 'string' && row.cwd.length > 0) return row.cwd
      } catch {}
      return undefined
    }

    function isDirectoryFailure(error) {
      return error !== null
        && typeof error === 'object'
        && error.code === 'workspace-file/not-regular-file'
        && error.details !== null
        && typeof error.details === 'object'
        && error.details.kind === 'directory'
    }

    async function directoryConfirmed(remote, sessionId, path, signal) {
      let stat
      try {
        stat = await remote.workspaceFiles.stat(sessionId, path, signal)
      } catch (error) {
        if (signal?.aborted) throw error
        return isDirectoryFailure(error)
      }
      if (signal?.aborted) return false
      if (stat?.ok === true) return false

      const error = stat?.error
      return isDirectoryFailure(error)
    }

    return {
      inject: [
        'contextMenus',
        'remote',
        'remote.workspaceFiles',
        'remote.desktopFiles',
        'sessions',
        'locale',
        'slots',
      ],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, MESSAGES),
          'folder-link-reveal: messages',
        )
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('contextMenu.icon', function* () {
          yield ctx.slots.register(
            { name: 'contextMenu.icon', key: 'folder-link-reveal.reveal' },
            FolderIcon,
          )
        })

        ctx.effect(
          () =>
            ctx.contextMenus.register({
              id: 'folder-link-reveal.file',
              target: 'file',
              order: 90,
              resolve: async (target, signal) => {
                const { sessionId, path } = target
                if (typeof sessionId !== 'string' || typeof path !== 'string' || path.length === 0) {
                  return []
                }

                const cwd = readSessionDirectory(ctx, sessionId)
                const absolutePath = normalizeLegacyDrivePath(resolveWorkspacePath(cwd, path))
                if (!isAbsoluteWorkspacePath(absolutePath)) return []

                let isDirectory = false
                try {
                  isDirectory = await directoryConfirmed(
                    ctx.remote,
                    sessionId,
                    absolutePath,
                    signal,
                  )
                } catch (error) {
                  if (signal?.aborted) throw error
                  return []
                }
                if (!isDirectory) return []

                return [
                  {
                    id: 'revealFolder',
                    icon: { key: 'folder-link-reveal.reveal' },
                    label: t('menu.revealFolder'),
                    failureLabel: t('action.revealFailed'),
                    run: async () => {
                      const result = await ctx.remote.desktopFiles.open({
                        path: absolutePath,
                        action: 'reveal',
                      })
                      if (result?.ok !== true) throw new Error('Folder reveal was refused')
                    },
                  },
                ]
              },
            }),
          'folder-link-reveal: folder file menu',
        )
      },
    }
  },
})
