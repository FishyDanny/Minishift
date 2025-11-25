import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  TextField,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Snackbar,
  Alert,
  Card,
  CardContent,
  IconButton,
  Collapse,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  archivePublishedTemplate,
  deleteTemplateRoster,
  deleteTemplateShifts,
  deleteTemplate,
  getShift,
  getTemplate,
  getTemplateFromStatus,
  getTemplateRoster,
  patchRoster,
  patchShift,
  postRoster,
  postShift,
  postTemplate,
  publishDraft,
} from '../api/ShiftTemplates.api';

import React, { useEffect, useState } from 'react';
import { colors } from '../theme/colors';
import { getUser } from 'src/utils/sessionUtils';
import {
  DraftTemplate,
  enumStatus,
  Template,
  DraftShift,
  DraftRoster,
  generateTemplatesFrontend,
  publishNewTemplate,
  buildRosterObject,
  cloneRosters,
} from '../utils/createTemplate';
import {
  ExpandMore,
  ExpandLess,
  ContentCopy,
  PlaylistAdd,
  RocketLaunch,
  EventAvailable,
  ArchiveOutlined,
  DeleteOutline,
  Edit,
  BrushOutlined,
} from '@mui/icons-material';
import { Role } from '@shared/types';

export default function ShiftTemplate() {
  const [status, setStatus] = useState(enumStatus.Published);
  const [publishedTemplates, setPublishedTemplates] = useState<Template[]>([]);
  const [draftTemplates, setDraftTemplates] = useState<Template[]>([]);
  const [archivedTemplates, setArchivedTemplates] = useState<Template[]>([]);
  const [currentTemplate, setCurrentTemplate] = useState<DraftTemplate>();
  const [currentTemplateId, setCurrentTemplateId] = useState('');
  const [creatingTemplate, create] = useState(false);
  const [createPopup, openCreate] = useState(false);
  const [createRoster, openRoster] = useState(false);
  const [createShift, openShift] = useState(false);
  const [rosterName, updateRosterName] = useState('');
  const [shiftsRoster, setShiftRoster] = useState(0);
  const [role, setRole] = useState(Role.Employee);
  const [templateName, setTemplateName] = useState('');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [reload, setReload] = useState(false);
  const [msg, setMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [expandable, setExpanded] = useState<Set<string>>(new Set());
  const [user] = useState(getUser());

  const toggleExpand = (templateId: string) => {
    const newExpanded = new Set(expandable);
    if (newExpanded.has(templateId)) newExpanded.delete(templateId);
    else newExpanded.add(templateId);
    setExpanded(newExpanded);
  };

  const handleTemplateCreate = async (
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();

    if (templateName === '') {
      setMsg({ type: 'error', text: 'Must have a template name' });
      return;
    } else {
      const draftTemplate: DraftTemplate = {
        company_id: user?.company_id ?? '',
        name: templateName,
        status: enumStatus.Draft,
        roster: [],
      };

      setCurrentTemplate(draftTemplate);
      openCreate(false);
      create(true);
    }
  };

  const handleRosterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const tempRoster = {
      id: currentTemplate?.roster.length ?? 0,
      name: rosterName,
      shifts: [],
    };

    currentTemplate?.roster.push(tempRoster);
    openRoster(false);
  };

  const handleDraftRosterSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    const roster = await postRoster(0, rosterName, []);
    patchRoster(roster.data.data[0].id, currentTemplateId);
    openRoster(false);
    setReload(!reload);
  };

  const handleDraftShiftSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    const shift = await postShift(shiftStart, shiftEnd, role);
    patchShift(shift.data.data[0].id, shiftsRoster);
    setReload(!reload);
    openShift(false);
  };

  const handlePublishDraft = async (id: string) => {
    publishDraft(id);
    setReload(!reload);
  };

  const handleDeleteTemplate = async (id: string) => {
    const template = await getTemplate(id);

    await Promise.all(
      template.data.data[0].rosters.map(async (rosterId: string) => {
        const tempRoster = await getTemplateRoster(rosterId);

        await Promise.all(
          JSON.parse(tempRoster.data.data[0].shifts).map(
            async (shiftId: string) => {
              deleteTemplateShifts(shiftId, rosterId);
            },
          ),
        );

        await deleteTemplateRoster(rosterId, id);
        return;
      }),
    );

    await deleteTemplate(id);
    setReload(!reload);
  };

  const handleRosterDelete = async (id: string, templateId: string) => {
    const roster = await getTemplateRoster(id);
    const shifts = JSON.parse(roster.data.data[0].shifts);

    shifts.map(async (shiftId: string) => {
      deleteTemplateShifts(shiftId, id);
    });

    deleteTemplateRoster(id, templateId);
    setReload(!reload);
  };

  const handleShiftDelete = async (id: string, rosterId: string) => {
    deleteTemplateShifts(id, rosterId);
    setReload(!reload);
  };

  const handleCopyPublish = async (id: string) => {
    const template = await getTemplate(id);
    const templateData = template.data.data[0];

    // GET THE ROSTERS YOU ARE CLONING
    const roster = await Promise.all(
      templateData.rosters.map(async (rosterId: string) => {
        // Now I have a map of every single rosterId - and from this I want to return the rosters. But I would need to return the shifts first.
        return await buildRosterObject(rosterId);
      }),
    );

    const rosterIds = await cloneRosters(roster.flat());

    postTemplate(
      templateData.company_id,
      templateData.template_name,
      enumStatus.Draft,
      rosterIds,
      templateData.created_by,
    );
    setReload(!reload);
  };

  const handleCreateShift = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const tempShift = {
      id: '0',
      time_start: shiftStart,
      time_end: shiftEnd,
      role: role,
    };

    currentTemplate?.roster
      .find((r) => r.id === shiftsRoster)
      ?.shifts.push(tempShift);
    openShift(false);
  };

  const handleArchivePublish = async (templateId: string) => {
    try {
      archivePublishedTemplate(templateId, enumStatus.Archived);
      setReload(!reload);
    } catch (err: unknown) {
      const error = err as { response?: { data?: unknown }; message?: string };
      console.error('❌ Publish error:', error.response?.data || error.message);
      setMsg({ type: 'error', text: 'Failed to archive template' });
    }
  };

  const handlePublish = async (
    e: React.MouseEvent<HTMLButtonElement>,
    isDraft: boolean,
  ) => {
    e.preventDefault();

    try {
      // Create fresh arrays for each template (fix concatenation bug)
      publishNewTemplate(currentTemplate, isDraft, user?.id);
      setMsg({
        type: 'success',
        text: isDraft
          ? 'Template draft has been made'
          : 'Template has been published',
      });
      setReload(!reload);
      create(false);
    } catch (err: unknown) {
      const error = err as { response?: { data?: unknown }; message?: string };
      console.error('❌ Publish error:', error.response?.data || error.message);
      setMsg({ type: 'error', text: 'Failed to publish template.' });
    }
  };

  useEffect(() => {
    const fetchAllTemplates = async () => {
      setLoading(true);
      const published_template = await getTemplateFromStatus(
        user?.company_id,
        enumStatus.Published,
        user?.id,
      );
      const draft_templates = await getTemplateFromStatus(
        user?.company_id,
        enumStatus.Draft,
        user?.id,
      );
      const archive_templates = await getTemplateFromStatus(
        user?.company_id,
        enumStatus.Archived,
        user?.id,
      );

      const published_array = await generateTemplatesFrontend(
        published_template.data.data,
      );
      const draft_array = await generateTemplatesFrontend(
        draft_templates.data.data,
      );
      const archive_array = await generateTemplatesFrontend(
        archive_templates.data.data,
      );

      setPublishedTemplates(published_array);
      setDraftTemplates(draft_array);
      setArchivedTemplates(archive_array);
      setLoading(false);
    };

    fetchAllTemplates();
  }, [user, reload]);

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 3, backgroundColor: 'grey', width: '100%', minHeight: '93vh' }}
    >
      <Snackbar
        open={!!msg}
        autoHideDuration={4000}
        onClose={() => setMsg(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {msg ? (
          <Alert
            onClose={() => setMsg(null)}
            severity={msg.type}
            variant="filled"
          >
            {msg.text}
          </Alert>
        ) : undefined}
      </Snackbar>

      <Box sx={{ backgroundColor: colors.light.background, width: '100%' }}>
        <Tabs
          value={status}
          onChange={(_, value) => setStatus(value)}
          centered
          textColor="primary"
        >
          <Tab label="Published" value={enumStatus.Published} />
          <Tab label="Drafts" value={enumStatus.Draft} />
          <Tab label="Archived" value={enumStatus.Archived} />
          <Tab label="Create Template" value={enumStatus.Create} />
        </Tabs>

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          {status === enumStatus.Published && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Published Templates{' '}
              </Typography>
              <Box
                sx={{
                  minHeight: '70vh',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2vh',
                }}
              >
                {loading ? (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      height: '50vh',
                      width: '100%',
                    }}
                  >
                    <CircularProgress size={60} thickness={5} />
                  </Box>
                ) : publishedTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Published Templates{' '}
                  </Typography>
                ) : (
                  publishedTemplates.map((template, _) => {
                    const isExpanded = expandable.has(template.id);
                    const newTemp = publishedTemplates.find(
                      (temp) => temp.id === template.id,
                    );

                    return (
                      <Card
                        key={template.id}
                        sx={{
                          border: isExpanded ? '2px solid' : '1px solid',
                          borderColor: colors.light.primary,
                          bgcolor: colors.template.bg,
                          marginLeft: '1vw',
                          marginRight: '1vw',
                        }}
                      >
                        <CardContent
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2,
                                justifyContent: 'space-between',
                                width: '100%',
                              }}
                            >
                              {isExpanded && (
                                <Box sx={{ display: 'flex' }}>
                                  <Tooltip title="Copy as Draft">
                                    <IconButton
                                      sx={{
                                        '&:hover': {
                                          bgcolor: colors.light.primaryHover,
                                        },
                                      }}
                                      size="small"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handleCopyPublish(template.id);
                                        toggleExpand(template.id);
                                      }}
                                    >
                                      <ContentCopy fontSize="small" />
                                    </IconButton>
                                  </Tooltip>

                                  {template.created_by === user?.id && (
                                    <Box>
                                      <Tooltip title="Archive">
                                        <IconButton
                                          sx={{
                                            '&:hover': {
                                              bgcolor:
                                                colors.light.primaryHover,
                                            },
                                          }}
                                          size="small"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            handleArchivePublish(template.id);
                                            toggleExpand(template.id);
                                          }}
                                        >
                                          <ArchiveOutlined />
                                        </IconButton>
                                      </Tooltip>

                                      <Tooltip title="Delete">
                                        <IconButton
                                          sx={{
                                            '&:hover': {
                                              bgcolor:
                                                colors.light.primaryHover,
                                            },
                                          }}
                                          size="small"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            handleDeleteTemplate(template.id);
                                          }}
                                        >
                                          <DeleteOutline />
                                        </IconButton>
                                      </Tooltip>
                                    </Box>
                                  )}
                                </Box>
                              )}

                              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {template.name}
                              </Typography>

                              <IconButton
                                sx={{
                                  '&:hover': {
                                    bgcolor: colors.light.primaryHover,
                                  },
                                }}
                                size="small"
                                onClick={() => toggleExpand(template.id)}
                              >
                                {isExpanded ? <ExpandLess /> : <ExpandMore />}
                              </IconButton>
                            </Box>
                          </Box>

                          <Collapse in={isExpanded}>
                            <Box
                              sx={{
                                p: 2,
                                color: colors.light.heading,
                                backgroundColor: colors.template.bg,
                                minHeight: '65vh',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2vh',
                              }}
                            >
                              {(newTemp?.roster as DraftRoster[][])?.map(
                                (roster, idx) => (
                                  <Box
                                    key={roster[0]?.id || idx}
                                    sx={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      backgroundColor: colors.light.surface,
                                      borderRadius: 2,
                                      border: '1px solid',
                                      borderColor: colors.template.border,
                                      minHeight: '20vh',
                                      gap: '1vh',
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                      }}
                                    >
                                      <Typography
                                        variant="h5"
                                        sx={{
                                          fontWeight: 600,
                                          color: colors.light.heading,
                                          paddingLeft: '2vw',
                                          paddingTop: '1vh',
                                        }}
                                      >
                                        {' '}
                                        {roster[0].name}{' '}
                                      </Typography>
                                    </Box>

                                    {roster[0].shifts.map(
                                      (shift: DraftShift) => (
                                        <Box
                                          sx={{
                                            backgroundColor:
                                              colors.shift.assigned.bg,
                                            border: '1px solid',
                                            borderColor:
                                              colors.shift.assigned.border,
                                            borderRadius: 1,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            minHeight: '3vh',
                                            marginLeft: '1vw',
                                            marginRight: '1vw',
                                          }}
                                        >
                                          <Box
                                            sx={{
                                              display: 'flex',
                                              gap: 3,
                                              alignItems: 'center',
                                            }}
                                          >
                                            <Chip
                                              label={
                                                shift.role === Role.TeamLeader
                                                  ? 'TL'
                                                  : 'TM'
                                              }
                                              size="small"
                                              sx={{
                                                color: colors.light.heading,
                                                fontWeight: 600,
                                              }}
                                            />
                                            <Typography
                                              sx={{
                                                fontWeight: 600,
                                                color: colors.light.heading,
                                              }}
                                            >
                                              {shift.time_start} -{' '}
                                              {shift.time_end}
                                            </Typography>
                                          </Box>
                                        </Box>
                                      ),
                                    )}
                                  </Box>
                                ),
                              )}
                            </Box>
                          </Collapse>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Draft && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Draft Templates{' '}
              </Typography>
              <Box
                sx={{
                  minHeight: '70vh',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2vh',
                }}
              >
                {loading ? (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      height: '50vh',
                      width: '100%',
                    }}
                  >
                    <CircularProgress size={60} thickness={5} />
                  </Box>
                ) : draftTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Draft Templates{' '}
                  </Typography>
                ) : (
                  draftTemplates.map((template, _) => {
                    const isExpanded = expandable.has(template.id);
                    const newTemp = draftTemplates.find(
                      (temp) => temp.id === template.id,
                    );

                    return (
                      <Card
                        key={template.id}
                        sx={{
                          border: isExpanded ? '2px solid' : '1px solid',
                          borderColor: colors.light.primary,
                          bgcolor: colors.template.bg,
                          marginLeft: '1vw',
                          marginRight: '1vw',
                        }}
                      >
                        <CardContent
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2,
                                justifyContent: 'space-between',
                                width: '100%',
                              }}
                            >
                              {isExpanded && (
                                <Box sx={{ display: 'flex' }}>
                                  <Tooltip title="Add Roster">
                                    <IconButton
                                      sx={{
                                        '&:hover': {
                                          bgcolor: colors.light.primaryHover,
                                        },
                                      }}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setCurrentTemplateId(template.id);
                                        openRoster(true);
                                      }}
                                    >
                                      <PlaylistAdd fontSize="small" />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Publish Draft">
                                    <IconButton
                                      sx={{
                                        '&:hover': {
                                          bgcolor: colors.light.primaryHover,
                                        },
                                      }}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handlePublishDraft(template.id);
                                        toggleExpand(template.id);
                                      }}
                                    >
                                      <RocketLaunch fontSize="small">
                                        {' '}
                                      </RocketLaunch>
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Delete">
                                    <IconButton
                                      sx={{
                                        '&:hover': {
                                          bgcolor: colors.light.primaryHover,
                                        },
                                      }}
                                      size="small"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handleDeleteTemplate(template.id);
                                      }}
                                    >
                                      <DeleteOutline />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              )}

                              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {template.name}
                              </Typography>

                              <IconButton
                                sx={{
                                  '&:hover': {
                                    bgcolor: colors.light.primaryHover,
                                  },
                                }}
                                size="small"
                                onClick={() => toggleExpand(template.id)}
                              >
                                {isExpanded ? <ExpandLess /> : <ExpandMore />}
                              </IconButton>
                            </Box>
                          </Box>

                          <Collapse in={isExpanded}>
                            <Box
                              sx={{
                                p: 2,
                                color: colors.light.heading,
                                backgroundColor: colors.template.bg,
                                minHeight: '65vh',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2vh',
                              }}
                            >
                              {(newTemp?.roster as DraftRoster[][])?.map(
                                (roster, idx) => (
                                  <Box
                                    key={roster[0]?.id || idx}
                                    sx={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      backgroundColor: colors.light.surface,
                                      borderRadius: 2,
                                      border: '1px solid',
                                      borderColor: colors.template.border,
                                      minHeight: '20vh',
                                      gap: '1vh',
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                      }}
                                    >
                                      <Typography
                                        variant="h5"
                                        sx={{
                                          fontWeight: 600,
                                          color: colors.light.heading,
                                          paddingLeft: '2vw',
                                          paddingTop: '1vh',
                                        }}
                                      >
                                        {' '}
                                        {roster[0].name}{' '}
                                      </Typography>
                                      <Box>
                                        <Tooltip title="Delete">
                                          <IconButton
                                            sx={{
                                              '&:hover': {
                                                bgcolor:
                                                  colors.light.primaryHover,
                                              },
                                            }}
                                            size="small"
                                            onClick={(e) => {
                                              e.preventDefault();
                                              handleRosterDelete(
                                                roster[0].id.toString(),
                                                template.id,
                                              );
                                            }}
                                          >
                                            <DeleteOutline />
                                          </IconButton>
                                        </Tooltip>

                                        <Tooltip title="Create Shift">
                                          <IconButton
                                            sx={{
                                              '&:hover': {
                                                bgcolor:
                                                  colors.light.primaryHover,
                                              },
                                            }}
                                            onClick={() => {
                                              setShiftRoster(
                                                Number(roster[0].id),
                                              );
                                              openShift(true);
                                            }}
                                          >
                                            <EventAvailable />
                                          </IconButton>
                                        </Tooltip>
                                      </Box>
                                    </Box>

                                    {roster[0].shifts.map(
                                      (shift: DraftShift) => (
                                        <Box
                                          sx={{
                                            backgroundColor:
                                              colors.shift.assigned.bg,
                                            border: '1px solid',
                                            borderColor:
                                              colors.shift.assigned.border,
                                            borderRadius: 1,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            minHeight: '3vh',
                                            marginLeft: '1vw',
                                            marginRight: '1vw',
                                          }}
                                        >
                                          <Box
                                            sx={{
                                              display: 'flex',
                                              gap: 3,
                                              alignItems: 'center',
                                            }}
                                          >
                                            <Chip
                                              label={
                                                shift.role === Role.TeamLeader
                                                  ? 'TL'
                                                  : 'TM'
                                              }
                                              size="small"
                                              sx={{
                                                color: colors.light.heading,
                                                fontWeight: 600,
                                              }}
                                            />
                                            <Typography
                                              sx={{
                                                fontWeight: 600,
                                                color: colors.light.heading,
                                              }}
                                            >
                                              {shift.time_start} -{' '}
                                              {shift.time_end}
                                            </Typography>
                                          </Box>
                                          <Box>
                                            <Tooltip title="Delete">
                                              <IconButton
                                                sx={{
                                                  '&:hover': {
                                                    bgcolor:
                                                      colors.light.primaryHover,
                                                  },
                                                }}
                                                size="small"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  handleShiftDelete(
                                                    shift.id,
                                                    roster[0].id.toString(),
                                                  );
                                                }}
                                              >
                                                <DeleteOutline />
                                              </IconButton>
                                            </Tooltip>
                                          </Box>
                                        </Box>
                                      ),
                                    )}
                                  </Box>
                                ),
                              )}
                            </Box>

                            <Dialog
                              open={createRoster}
                              onClose={() => openRoster(false)}
                            >
                              <DialogTitle
                                sx={{
                                  color: colors.light.heading,
                                  fontWeight: 600,
                                }}
                              >
                                {' '}
                                Create Roster{' '}
                              </DialogTitle>
                              <DialogContent>
                                <Box
                                  component="form"
                                  onSubmit={handleDraftRosterSubmit}
                                  sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 2,
                                    pt: 1,
                                  }}
                                >
                                  <TextField
                                    id="rostertype"
                                    name="rostertype"
                                    label="Roster Name"
                                    fullWidth
                                    required
                                    onChange={(e) =>
                                      updateRosterName(e.target.value)
                                    }
                                  />
                                  <Button
                                    type="submit"
                                    variant="contained"
                                    sx={{
                                      bgcolor: colors.light.primary,
                                      '&:hover': {
                                        bgcolor: colors.light.primaryHover,
                                      },
                                    }}
                                  >
                                    Submit
                                  </Button>
                                </Box>
                              </DialogContent>
                            </Dialog>

                            <Dialog
                              open={createShift}
                              onClose={() => openShift(false)}
                              sx={{
                                color: colors.light.heading,
                                fontWeight: 600,
                              }}
                            >
                              <DialogTitle
                                sx={{
                                  color: colors.light.heading,
                                  fontWeight: 600,
                                }}
                              >
                                {' '}
                                Create Shift{' '}
                              </DialogTitle>
                              <DialogContent>
                                <Box
                                  component="form"
                                  onSubmit={(e) => handleDraftShiftSubmit(e)}
                                  sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 2,
                                    pt: 1,
                                  }}
                                >
                                  <Box sx={{ display: 'flex', gap: 2 }}>
                                    <TextField
                                      fullWidth
                                      label="Start Time"
                                      type="time"
                                      value={shiftStart}
                                      onChange={(e) =>
                                        setShiftStart(e.target.value)
                                      }
                                      required
                                    />
                                    <TextField
                                      fullWidth
                                      label="End Time"
                                      type="time"
                                      value={shiftEnd}
                                      onChange={(e) =>
                                        setShiftEnd(e.target.value)
                                      }
                                      required
                                    />
                                  </Box>
                                  <FormControl fullWidth>
                                    <InputLabel>Role</InputLabel>
                                    <Select
                                      value={role}
                                      label="Role"
                                      onChange={(e) =>
                                        setRole(e.target.value as Role)
                                      }
                                    >
                                      <MenuItem value={Role.TeamLeader}>
                                        Team Leader
                                      </MenuItem>
                                      <MenuItem value={Role.Employee}>
                                        Team Member
                                      </MenuItem>
                                    </Select>
                                  </FormControl>
                                  <Button
                                    type="submit"
                                    variant="contained"
                                    sx={{
                                      bgcolor: colors.light.primary,
                                      '&:hover': {
                                        bgcolor: colors.light.primaryHover,
                                      },
                                    }}
                                  >
                                    Submit
                                  </Button>
                                </Box>
                              </DialogContent>
                            </Dialog>
                          </Collapse>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Archived && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Archived Templates{' '}
              </Typography>
              <Box
                sx={{
                  minHeight: '70vh',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2vh',
                }}
              >
                {loading ? (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      height: '50vh',
                      width: '100%',
                    }}
                  >
                    <CircularProgress size={60} thickness={5} />
                  </Box>
                ) : archivedTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Published Templates{' '}
                  </Typography>
                ) : (
                  archivedTemplates.map((template, _) => {
                    const isExpanded = expandable.has(template.id);
                    const newTemp = archivedTemplates.find(
                      (temp) => temp.id === template.id,
                    );

                    return (
                      <Card
                        key={template.id}
                        sx={{
                          border: isExpanded ? '2px solid' : '1px solid',
                          borderColor: colors.light.primary,
                          bgcolor: colors.template.bg,
                          marginLeft: '1vw',
                          marginRight: '1vw',
                        }}
                      >
                        <CardContent
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2,
                                justifyContent: 'space-between',
                                width: '100%',
                              }}
                            >
                              {isExpanded && (
                                <Tooltip title="Delete">
                                  <IconButton
                                    sx={{
                                      '&:hover': {
                                        bgcolor: colors.light.primaryHover,
                                      },
                                    }}
                                    size="small"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleDeleteTemplate(template.id);
                                    }}
                                  >
                                    <DeleteOutline />
                                  </IconButton>
                                </Tooltip>
                              )}

                              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {template.name}
                              </Typography>

                              <IconButton
                                sx={{
                                  '&:hover': {
                                    bgcolor: colors.light.primaryHover,
                                  },
                                }}
                                size="small"
                                onClick={() => toggleExpand(template.id)}
                              >
                                {isExpanded ? <ExpandLess /> : <ExpandMore />}
                              </IconButton>
                            </Box>
                          </Box>

                          <Collapse in={isExpanded}>
                            <Box
                              sx={{
                                p: 2,
                                color: colors.light.heading,
                                backgroundColor: colors.template.bg,
                                minHeight: '65vh',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2vh',
                              }}
                            >
                              {(newTemp?.roster as DraftRoster[][])?.map(
                                (roster, idx) => (
                                  <Box
                                    key={roster[0]?.id || idx}
                                    sx={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      backgroundColor: colors.light.surface,
                                      borderRadius: 2,
                                      border: '1px solid',
                                      borderColor: colors.template.border,
                                      minHeight: '20vh',
                                      gap: '1vh',
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                      }}
                                    >
                                      <Typography
                                        variant="h5"
                                        sx={{
                                          fontWeight: 600,
                                          color: colors.light.heading,
                                          paddingLeft: '2vw',
                                          paddingTop: '1vh',
                                        }}
                                      >
                                        {' '}
                                        {roster[0].name}{' '}
                                      </Typography>
                                    </Box>

                                    {roster[0].shifts.map(
                                      (shift: DraftShift) => (
                                        <Box
                                          sx={{
                                            backgroundColor:
                                              colors.shift.assigned.bg,
                                            border: '1px solid',
                                            borderColor:
                                              colors.shift.assigned.border,
                                            borderRadius: 1,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            minHeight: '3vh',
                                            marginLeft: '1vw',
                                            marginRight: '1vw',
                                          }}
                                        >
                                          <Box
                                            sx={{
                                              display: 'flex',
                                              gap: 3,
                                              alignItems: 'center',
                                            }}
                                          >
                                            <Chip
                                              label={
                                                shift.role === Role.TeamLeader
                                                  ? 'TL'
                                                  : 'TM'
                                              }
                                              size="small"
                                              sx={{
                                                color: colors.light.heading,
                                                fontWeight: 600,
                                              }}
                                            />
                                            <Typography
                                              sx={{
                                                fontWeight: 600,
                                                color: colors.light.heading,
                                              }}
                                            >
                                              {shift.time_start} -{' '}
                                              {shift.time_end}
                                            </Typography>
                                          </Box>
                                        </Box>
                                      ),
                                    )}
                                  </Box>
                                ),
                              )}
                            </Box>
                          </Collapse>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Create && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexDirection: creatingTemplate ? 'row-reverse' : 'row',
                }}
              >
                {!creatingTemplate && (
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: '600', paddingLeft: '3vw' }}
                  >
                    {' '}
                    Create Template:{' '}
                  </Typography>
                )}
                {!creatingTemplate && (
                  <Tooltip title="Create">
                    <IconButton
                      sx={{ '&:hover': { bgcolor: colors.light.primaryHover } }}
                      size="small"
                      onClick={(_e) => {
                        openCreate(true);
                      }}
                    >
                      <BrushOutlined />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>

              <Box sx={{ minHeight: '70vh' }}>
                {!creatingTemplate && (
                  <Typography variant="h6">
                    {' '}
                    Click the button to create a template!{' '}
                  </Typography>
                )}
                {creatingTemplate && (
                  <Box
                    sx={{
                      p: 2,
                      border: '2px solid',
                      borderColor: colors.light.primary,
                      color: colors.light.heading,
                      backgroundColor: colors.template.bg,
                      minHeight: '65vh',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2vh',
                      marginLeft: '1vw',
                      marginRight: '1vw',
                    }}
                  >
                    <Box
                      sx={{ display: 'flex', justifyContent: 'space-between' }}
                    >
                      <Typography
                        variant="h5"
                        sx={{
                          fontWeight: '600',
                          paddingBottom: '1vh',
                          paddingLeft: '3vw',
                        }}
                      >
                        {' '}
                        {currentTemplate?.name}{' '}
                      </Typography>

                      <Box sx={{ display: 'flex' }}>
                        <Tooltip title="Add Roster">
                          <IconButton
                            sx={{
                              '&:hover': { bgcolor: colors.light.primaryHover },
                            }}
                            onClick={() => {
                              openRoster(true);
                            }}
                          >
                            <PlaylistAdd fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Discard">
                          <IconButton
                            sx={{
                              '&:hover': { bgcolor: colors.light.primaryHover },
                            }}
                            size="small"
                            onClick={(e) => {
                              e.preventDefault();
                              create(false);
                            }}
                          >
                            <DeleteOutline />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Save as Draft">
                          <IconButton
                            sx={{
                              '&:hover': { bgcolor: colors.light.primaryHover },
                            }}
                            size="small"
                            onClick={(e) => {
                              handlePublish(e, true);
                            }}
                          >
                            <Edit />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Publish">
                          <IconButton
                            sx={{
                              '&:hover': { bgcolor: colors.light.primaryHover },
                            }}
                            size="small"
                            onClick={(e) => {
                              handlePublish(e, false);
                            }}
                          >
                            <RocketLaunch />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {currentTemplate?.roster.map((roster, _) => (
                      <div key={roster.id}>
                        <Box
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            backgroundColor: colors.light.surface,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: colors.template.border,
                            minHeight: '20vh',
                            gap: '1vh',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                            }}
                          >
                            <Typography
                              variant="h5"
                              sx={{
                                fontWeight: 600,
                                color: colors.light.heading,
                                paddingLeft: '2vw',
                                paddingTop: '1vh',
                              }}
                            >
                              {' '}
                              {roster.name}{' '}
                            </Typography>

                            <Tooltip title="Create Shift">
                              <IconButton
                                sx={{
                                  '&:hover': {
                                    bgcolor: colors.light.primaryHover,
                                  },
                                }}
                                onClick={() => {
                                  setShiftRoster(roster.id);
                                  openShift(true);
                                }}
                              >
                                <EventAvailable />
                              </IconButton>
                            </Tooltip>
                          </Box>

                          {roster.shifts.map((shift, _) => (
                            <Box
                              sx={{
                                backgroundColor: colors.shift.assigned.bg,
                                border: '1px solid',
                                borderColor: colors.shift.assigned.border,
                                borderRadius: 1,
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                minHeight: '3vh',
                                marginLeft: '1vh',
                                marginRight: '1vh',
                              }}
                            >
                              <Box
                                sx={{
                                  display: 'flex',
                                  gap: 3,
                                  alignItems: 'center',
                                }}
                              >
                                <Chip
                                  label={
                                    shift.role === Role.TeamLeader ? 'TL' : 'TM'
                                  }
                                  size="small"
                                  sx={{
                                    color: colors.light.heading,
                                    fontWeight: 600,
                                  }}
                                />
                                <Typography
                                  sx={{
                                    fontWeight: 600,
                                    color: colors.light.heading,
                                  }}
                                >
                                  {shift.time_start} - {shift.time_end}
                                </Typography>
                              </Box>
                            </Box>
                          ))}
                        </Box>
                      </div>
                    ))}
                  </Box>
                )}
              </Box>
              {/*Dialog for creating new template*/}
              <Dialog open={createPopup} onClose={() => openCreate(false)}>
                <DialogTitle> Create New Template </DialogTitle>
                <DialogContent>
                  <Box component="form">
                    <TextField
                      label="Name"
                      fullWidth
                      required
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                    />
                  </Box>
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => openCreate(false)}>Cancel</Button>
                  <Button
                    onClick={(e) => {
                      handleTemplateCreate(e);
                    }}
                  >
                    {' '}
                    Submit
                  </Button>
                </DialogActions>
              </Dialog>
              {/*Dialog for creating new roster*/}
              <Dialog open={createRoster} onClose={() => openRoster(false)}>
                <DialogTitle
                  sx={{ color: colors.light.heading, fontWeight: 600 }}
                >
                  {' '}
                  Create Roster{' '}
                </DialogTitle>
                <DialogContent>
                  <Box
                    component="form"
                    onSubmit={handleRosterSubmit}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      pt: 1,
                    }}
                  >
                    <TextField
                      id="rostertype"
                      name="rostertype"
                      label="Roster Name"
                      fullWidth
                      required
                      onChange={(e) => updateRosterName(e.target.value)}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      sx={{
                        bgcolor: colors.light.primary,
                        '&:hover': { bgcolor: colors.light.primaryHover },
                      }}
                    >
                      Submit
                    </Button>
                  </Box>
                </DialogContent>
              </Dialog>

              {/*Dialog for creating new shift*/}
              <Dialog
                open={createShift}
                onClose={() => openShift(false)}
                sx={{ color: colors.light.heading, fontWeight: 600 }}
              >
                <DialogTitle> </DialogTitle>
                <DialogContent>
                  <Box
                    component="form"
                    onSubmit={(e) => handleCreateShift(e)}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      pt: 1,
                    }}
                  >
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <TextField
                        fullWidth
                        label="Start Time"
                        type="time"
                        value={shiftStart}
                        onChange={(e) => setShiftStart(e.target.value)}
                        required
                      />
                      <TextField
                        fullWidth
                        label="End Time"
                        type="time"
                        value={shiftEnd}
                        onChange={(e) => setShiftEnd(e.target.value)}
                        required
                      />
                    </Box>
                    <FormControl fullWidth>
                      <InputLabel>Role</InputLabel>
                      <Select
                        value={role}
                        label="Role"
                        onChange={(e) => setRole(e.target.value as Role)}
                      >
                        <MenuItem value={Role.TeamLeader}>Team Leader</MenuItem>
                        <MenuItem value={Role.Employee}>Team Member</MenuItem>
                      </Select>
                    </FormControl>
                    <Button
                      type="submit"
                      variant="contained"
                      sx={{
                        bgcolor: colors.light.primary,
                        '&:hover': { bgcolor: colors.light.primaryHover },
                      }}
                    >
                      Submit
                    </Button>
                  </Box>
                </DialogContent>
              </Dialog>
            </Box>
          )}
        </Box>
      </Box>
    </Container>
  );
}
